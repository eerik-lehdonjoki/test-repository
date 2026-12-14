# Nordic Forest

Kuvitettu retki Kolin rantametsään Pielisen äärelle. Etsi neljä eläintä, kuuntele veden liplatusta ja vaihda maisema revontuliyöhön.

| Päivä | Yö |
| --- | --- |
| [![Kettu rantakalliolla, joutsen Pielisellä ja hirvi vastapäisellä rannalla](docs/paiva.webp)](docs/paiva.webp) | [![Revontulet järven yllä ja helmipöllö männyn oksalla](docs/yo.webp)](docs/yo.webp) |

## Kokeile

- Valitse eläin tai sen vieressä oleva plusmerkki. **Eläinkirjasta** löydät lajikortit, vihjeet ja mahdollisuuden aloittaa alusta.
- Vaihda **Päivä** ja **Yö**. Helmipöllö ilmestyy hämärässä. Napauta järveä, niin veteen leviää renkaita.
- Ota **Luonnonäänet** käyttöön, kun haluat kuunnella. Päivällä kuuluvat linnut, yöllä siritys ja kummassakin Pielisen aallot. Äänet hiljenevät, kun välilehti jää taustalle.
- Voit pysäyttää animaatiot erikseen. Jos laitteen asetuksissa on valittu liikkeen vähentäminen, maisema avautuu pysäytettynä. Koko näytön painike piilottaa säätimet selaimissa, joissa koko näyttö ei ole käytettävissä.
- Näppäimistöllä voit liikkua sarkaimella ja valita Enterillä tai välilyönnillä. Esc sulkee avoimen kortin tai eläinkirjan.

Löydöt tallentuvat saman selaimen paikalliseen muistiin. Jos selain estää tallentamisen, löydöt säilyvät sivun uudelleenlataukseen asti. Sivustossa ei ole analytiikkaa eikä se käytä ulkoisia tiedostopalveluja.

## Esikatselu omalla koneella

Pura ZIP-tiedosto. Käytä paikallista verkkopalvelinta, jotta fontit ja äänimaisemien pehmeät siirtymät toimivat luotettavasti. Jos koneellasi on Python 3, suorita `index.html`-tiedoston sisältävässä kansiossa

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Avaa sitten [localhost portissa 8000](http://127.0.0.1:8000/). Palvelimen voi sulkea näppäinyhdistelmällä Ctrl+C.

## Julkaisu GitHub Pagesissa

Sivusto on valmis julkaistavaksi suoraan repositorion juuresta. Erillistä käännöstä tai riippuvuuksien asennusta ei tarvita.

1. Avaa [repositorion Pages-asetukset](https://github.com/eerik-lehdonjoki/test-repository/settings/pages).
2. Valitse **Build and deployment** -kohdassa lähteeksi **Deploy from a branch**.
3. Valitse haara **main**, kansio **/ (root)** ja paina **Save**.
4. Odota julkaisun valmistumista ja avaa sivu **Visit site** -painikkeesta. Oletusosoite on `https://eerik-lehdonjoki.github.io/test-repository/`.

Yksityisen repositorion Pages-tuki riippuu [GitHub-tilauksesta](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Julkaistu sivu voi olla julkinen, vaikka lähdekoodi on yksityinen. Tarkista näkyvyys ennen julkaisua.

## Rakenne

| Tiedosto | Sisältö |
| --- | --- |
| `index.html` | Sivun rakenne, painikkeet, SVG-kuvakkeet ja erikokoisten näyttöjen kuvat |
| `styles.css` | Sommittelu, värit, siirtymät ja eläinkirja |
| `js/scene.js` | Canvas-animaatiot, linnut, pilvet, vesipinta, heijastukset ja revontulet |
| `js/app.js` | Lajikorttien tekstit, löydöt, vuorokaudenaika ja säätimet |
| `js/sound.js` | Ääniraitojen lataus, toisto ja äänenvoimakkuuden muutokset |
| `assets/` | Kuvat, äänet, kuvake, fontit ja fonttien lisenssit |
| `docs/` | Tämän ohjeen kuvakaappaukset |

Kaikki sivuston tiedostopolut ovat suhteellisia, joten sivun voi sijoittaa myös alikansioon. `.nojekyll` ohittaa GitHub Pagesin Jekyll-käsittelyn.

## Kuvitus, äänitteet ja fontit

Maisemat ja eläinkuvat on luotu tätä sivustoa varten OpenAI ImageGenillä. Kuvitus on tulkinta Kolin seudusta. Liikkuvat luonnonilmiöt piirretään selaimessa JavaScriptillä.

Äänimaisemat on koostettu seuraavista Freesoundin [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) -äänitteistä. Äänitteistä on valittu otteita, joita on suodatettu, miksattu ja yhdistetty pehmeästi toistuviksi MP3-raidoiksi.

| Äänittäjä | Alkuperäinen äänite | Käyttö |
| --- | --- | --- |
| GirlWithSoundRecorder | [Pielinen Lake](https://freesound.org/people/GirlWithSoundRecorder/sounds/439292/) | Järven aallot |
| Pensseli | [Lintuja ja käki.wav](https://freesound.org/people/Pensseli/sounds/476638/) | Päivän linnunlaulu |
| Villehardt | [Forest Summer Day – Finland](https://freesound.org/people/Villehardt/sounds/613995/) | Metsän taustaäänet |
| one_moment | [Podlasie summer evening](https://freesound.org/people/one_moment/sounds/850483/) | Yön siritys |

[Newsreader](assets/fonts/OFL-Newsreader.txt) ja [DM Sans](assets/fonts/OFL-DM-Sans.txt) toimitetaan paikallisina WOFF2-tiedostoina Fontsource-kokoelmasta. Kumpikin fontti on lisensoitu SIL Open Font License 1.1 -lisenssillä.
