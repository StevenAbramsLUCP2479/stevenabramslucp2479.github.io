#!/usr/bin/env ruby
# Uses Ruby's standard OpenSSL library; source materials remain in ignored local/.
require 'openssl'
require 'json'
require 'base64'
require 'io/console'
require 'fileutils'

root = File.expand_path('..', __dir__)
course = ARGV.shift || 'medische-statistiek-2'
abort 'Gebruik: ruby scripts/encrypt_course.rb [medische-statistiek-1|medische-statistiek-2|data-management-and-statistical-software]' unless ARGV.empty? && %w[medische-statistiek-1 medische-statistiek-2 data-management-and-statistical-software].include?(course)
source = File.join(root, 'local/courses', course)
names = course == 'data-management-and-statistical-software' ? ['Introduction to R', 'Data Management', 'Assignments', 'Slides', 'Sample exams', 'Formula sheet'] : %w[Verwerkingsopdrachten Slides Voorbeeldexamens Formularium]
password = ENV['COURSE_PASSWORD']
unless password
  abort 'Run in a terminal to enter the course password.' unless $stdin.tty?
  print 'Cursuswachtwoord: '
  password = $stdin.noecho(&:gets).to_s.chomp
  puts
  print 'Herhaal wachtwoord: '
  confirmation = $stdin.noecho(&:gets).to_s.chomp
  puts
  abort 'Wachtwoorden komen niet overeen.' unless password == confirmation
end
abort 'Wachtwoord mag niet leeg zijn.' if password.empty?

def read_folder(path, name)
  abort "Symbolische links zijn niet toegestaan: #{path}" if File.symlink?(path)
  files = []
  folders = []
  Dir.children(path).sort.each do |filename|
    next if filename.start_with?('.')
    full = File.join(path, filename)
    abort "Symbolische links zijn niet toegestaan: #{full}" if File.symlink?(full)
    if File.directory?(full)
      folders << read_folder(full, filename)
    elsif File.file?(full)
      files << { name: filename, data: Base64.strict_encode64(File.binread(full)) }
    else
      abort "Niet-ondersteund bestand: #{full}"
    end
  end
  { name: name, files: files, folders: folders }
end

def count_files(folder)
  folder[:files].length + folder[:folders].sum { |child| count_files(child) }
end

# Reject links at each source ancestor before creating or reading directories.
['local', 'local/courses', "local/courses/#{course}"].each do |relative|
  path = File.join(root, relative)
  abort "Symbolische links zijn niet toegestaan: #{path}" if File.symlink?(path)
end
folders = names.map do |name|
  path = File.join(source, name)
  abort "Symbolische links zijn niet toegestaan: #{path}" if File.symlink?(path)
  FileUtils.mkdir_p(path)
  read_folder(path, name)
end
salt = OpenSSL::Random.random_bytes(16)
iv = OpenSSL::Random.random_bytes(12)
iterations = 600_000
key = OpenSSL::PKCS5.pbkdf2_hmac(password, salt, iterations, 32, 'sha256')
cipher = OpenSSL::Cipher.new('aes-256-gcm')
cipher.encrypt
cipher.key = key
cipher.iv = iv
cipher.auth_data = ''
encrypted = cipher.update(JSON.generate({ folders: folders })) + cipher.final
payload = { version: 1, iterations: iterations, salt: Base64.strict_encode64(salt), iv: Base64.strict_encode64(iv), data: Base64.strict_encode64(encrypted + cipher.auth_tag) }
output = File.join(root, 'assets/courses', "#{course}.json")
FileUtils.mkdir_p(File.dirname(output))
File.write(output, JSON.generate(payload) + "\n")
puts "Versleuteld: #{folders.sum { |folder| count_files(folder) }} bestanden in #{folders.length} hoofdmappen (inclusief submappen)."
