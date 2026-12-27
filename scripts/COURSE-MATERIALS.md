# Cursusmateriaal Medische Statistiek 2

De cursuspagina staat op `/education/medische-statistiek-2/`.
Plaats bestanden in deze lokale mappen of in zelf aangemaakte submappen:

- `local/courses/medische-statistiek-2/Verwerkingsopdrachten/`
- `local/courses/medische-statistiek-2/Slides/`
- `local/courses/medische-statistiek-2/Voorbeeldexamens/`
- `local/courses/medische-statistiek-2/Formularium/`

Submappen mogen meerdere niveaus diep zijn, bijvoorbeeld
`Slides/Hoofdstuk 1/Les 1.pdf` of
`Verwerkingsopdrachten/Week 1/Oplossingen/Antwoorden.pdf`.
Na het ontgrendelen verschijnen ze als uitklapbare mappen. Bestanden rechtstreeks
in de hoofdmappen blijven werken. Ook lege submappen worden weergegeven.
Mapnamen, bestandsnamen en inhoud worden samen versleuteld. Verborgen bestanden
(en mappen waarvan de naam met een punt begint) worden overgeslagen; symbolische
links worden geweigerd.

`local/` is uitgesloten van Git en Jekyll. Bewaar zelf een back-up van deze
bronbestanden. Zet cursusbestanden niet in publieke mappen zoals `files/`.

Voer na elke wijziging vanuit de websitemap uit:

```sh
PATH=/opt/homebrew/opt/ruby@3.3/bin:$PATH ruby scripts/encrypt_course.rb
```

Voer tweemaal het afgesproken cursuswachtwoord in. Het wachtwoord wordt niet
opgeslagen in de websitecode. Het script maakt één versleutelde bundel met alle
bestanden; de browser laadt deze volledig bij het openen van de cursus. Voor
grote bestanden of video's is een onderwijsplatform geschikter.

Lokaal bekijken:

```sh
PATH=/opt/homebrew/opt/ruby@3.3/bin:$PATH bundle exec jekyll serve --host 127.0.0.1
```

Open http://127.0.0.1:4000/education/medische-statistiek-2/ en controleer het
wachtwoord, de vier mappen en eventuele downloads. Alleen de versleutelde bundel
in `assets/courses/` en de pagina, CSS en JavaScript worden gepubliceerd.

GitHub Pages biedt hier geen serverauthenticatie. De inhoud wordt versleuteld
met AES-256-GCM en een via PBKDF2-SHA256 afgeleide sleutel. De browser bewaart het
wachtwoord niet. Een openbare cursuscode met academiejaar is een voorspelbaar
wachtwoord; gebruik deze aanpak niet voor vertrouwelijke gegevens of geheime
examenvragen. Gedownloade bestanden kunnen door deelnemers worden gedeeld.
