require 'minitest/autorun'
require 'tmpdir'
require 'fileutils'
require 'open3'
require 'json'
require 'base64'
require 'openssl'

class CourseEncryptionTest < Minitest::Test
  NAMES = %w[Verwerkingsopdrachten Slides Voorbeeldexamens Formularium].freeze

  def setup
    @root = Dir.mktmpdir('course-test-')
    FileUtils.mkdir_p(File.join(@root, 'scripts'))
    @script = File.join(@root, 'scripts/encrypt_course.rb')
    FileUtils.cp(File.join(__dir__, 'encrypt_course.rb'), @script)
    @source = File.join(@root, 'local/courses/medische-statistiek-2')
    NAMES.each do |name|
      directory = File.join(@source, name)
      FileUtils.mkdir_p(File.join(directory, 'Hoofdstuk 1', 'Oplossingen'))
      FileUtils.mkdir_p(File.join(directory, 'Lege map'))
      File.binwrite(File.join(directory, 'Overzicht.pdf'), "%PDF-test\x00\xff".b)
      File.binwrite(File.join(directory, 'Hoofdstuk 1', 'Oplossingen', 'Antwoorden.pdf'), "%PDF-antwoord\x00".b)
      File.write(File.join(directory, '.DS_Store'), 'ignored')
    end
  end

  def teardown
    FileUtils.remove_entry(@root)
  end

  def generate
    Open3.capture3({ 'COURSE_PASSWORD' => 'test-password' }, RbConfig.ruby, @script)
  end

  def decrypt(payload, password)
    data = Base64.strict_decode64(payload.fetch('data'))
    cipher = OpenSSL::Cipher.new('aes-256-gcm')
    cipher.decrypt
    cipher.key = OpenSSL::PKCS5.pbkdf2_hmac(password, Base64.strict_decode64(payload.fetch('salt')), payload.fetch('iterations'), 32, 'sha256')
    cipher.iv = Base64.strict_decode64(payload.fetch('iv'))
    cipher.auth_tag = data[-16, 16]
    cipher.auth_data = ''
    JSON.parse(cipher.update(data[0...-16]) + cipher.final)
  end

  def test_nested_and_root_files_round_trip_in_all_sections
    stdout, stderr, status = generate
    assert status.success?, stderr
    assert_includes stdout, '8 bestanden'
    raw = File.read(File.join(@root, 'assets/courses/medische-statistiek-2.json'))
    refute_includes raw, 'Antwoorden.pdf'
    payload = JSON.parse(raw)
    folders = decrypt(payload, 'test-password').fetch('folders')
    assert_equal NAMES, folders.map { |folder| folder.fetch('name') }
    folders.each do |folder|
      assert_equal ['Overzicht.pdf'], folder.fetch('files').map { |file| file.fetch('name') }
      assert_equal "%PDF-test\x00\xff".b, Base64.strict_decode64(folder.fetch('files').first.fetch('data'))
      chapter, empty = folder.fetch('folders')
      assert_equal 'Hoofdstuk 1', chapter.fetch('name')
      answers = chapter.fetch('folders').first.fetch('files').first
      assert_equal 'Antwoorden.pdf', answers.fetch('name')
      assert_equal "%PDF-antwoord\x00".b, Base64.strict_decode64(answers.fetch('data'))
      assert_empty empty.fetch('files')
      assert_empty empty.fetch('folders')
    end
    assert_raises(OpenSSL::Cipher::CipherError) { decrypt(payload, 'wrong-password') }
  end

  def test_course_one_is_separate_and_does_not_replace_course_two
    assert generate.last.success?
    second_path = File.join(@root, 'assets/courses/medische-statistiek-2.json')
    second_original = File.binread(second_path)
    first_source = File.join(@root, 'local/courses/medische-statistiek-1')
    FileUtils.cp_r(@source, first_source)
    _, stderr, status = Open3.capture3({ 'COURSE_PASSWORD' => 'first-course-password' }, RbConfig.ruby, @script, 'medische-statistiek-1')
    assert status.success?, stderr
    first_payload = JSON.parse(File.read(File.join(@root, 'assets/courses/medische-statistiek-1.json')))
    first = decrypt(first_payload, 'first-course-password')
    assert_equal NAMES, first.fetch('folders').map { |folder| folder.fetch('name') }
    assert_equal 'Antwoorden.pdf', first.fetch('folders').first.fetch('folders').first.fetch('folders').first.fetch('files').first.fetch('name')
    assert_raises(OpenSSL::Cipher::CipherError) { decrypt(first_payload, 'test-password') }
    assert_equal second_original, File.binread(second_path)
  end

  def test_english_course_has_separate_folders_and_password
    assert generate.last.success?
    second_path = File.join(@root, 'assets/courses/medische-statistiek-2.json')
    original = File.binread(second_path)
    slug = 'data-management-and-statistical-software'
    _, stderr, status = Open3.capture3({ 'COURSE_PASSWORD' => 'english-course-password' }, RbConfig.ruby, @script, slug)
    assert status.success?, stderr
    payload = JSON.parse(File.read(File.join(@root, 'assets/courses', "#{slug}.json")))
    folders = decrypt(payload, 'english-course-password').fetch('folders')
    assert_equal ['Introduction to R', 'Data Management', 'Assignments', 'Slides', 'Sample exams', 'Formula sheet'], folders.map { |f| f.fetch('name') }
    assert_raises(OpenSSL::Cipher::CipherError) { decrypt(payload, 'test-password') }
    assert_equal original, File.binread(second_path)
  end

  def test_symlink_is_rejected_without_overwriting_bundle
    assert generate.last.success?
    output = File.join(@root, 'assets/courses/medische-statistiek-2.json')
    original = File.binread(output)
    File.symlink(File.join(@source, 'Slides'), File.join(@source, 'Formularium', 'Linked folder'))
    _, stderr, status = generate
    refute status.success?
    assert_includes stderr, 'Symbolische links zijn niet toegestaan'
    assert_equal original, File.binread(output)
  end
end
