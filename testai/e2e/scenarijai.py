# Visų panaudojimo atvejų (ir jų alternatyvių scenarijų) patikrinimas naršyklėje.
# Paleidimas: serveris su demonstraciniais duomenimis (npm run seed) turi veikti adresu http://localhost:3000.
#   python3 testai/e2e/scenarijai.py [ekranų_aplankas] [serverio_žurnalas]
# Ekrano nuotraukos naudojamos ataskaitos 4.3 skyriuje.
import json, os, re, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright, expect

URL = "http://localhost:3000/#"
EKR = sys.argv[1] if len(sys.argv) > 1 else "ekranai"
ZURNALAS = sys.argv[2] if len(sys.argv) > 2 else "/tmp/srv.log"
os.makedirs(EKR, exist_ok=True)
klaidos = []
nr = [0]
patikrinta = []

def foto(p, vardas):
    nr[0] += 1
    p.wait_for_timeout(350)
    p.add_style_tag(content="header{position:static !important}")
    p.screenshot(path=f"{EKR}/{nr[0]:02d}_{vardas}.png", full_page=True)

def kodas_is_zurnalo():
    time.sleep(0.6)
    return re.findall(r"kodas: (\d{6})", open(ZURNALAS, encoding="utf-8").read())[-1]

def prisijungti(p, pastas):
    p.goto(URL + "/prisijungti")
    p.fill("#pastas", pastas)
    p.fill("#slaptazodis", "Noodle2026")
    p.click("button[type=submit]")
    p.wait_for_url(re.compile(r"#/$"))

def atsijungti(p):
    p.click("header >> text=Atsijungti")
    p.wait_for_timeout(300)

def matosi(p, tekstas):
    expect(p.get_by_text(tekstas).first).to_be_visible(timeout=8000)

def dialogo_salinti(p):
    p.get_by_role("dialog").get_by_role("button", name="Pašalinti", exact=True).click()

def eilute(p, tekstas):
    return p.locator("div.rounded-lg.border", has_text=tekstas)

def api(kelias, raktas=None, metodas="GET"):
    uzkl = urllib.request.Request("http://localhost:3000/api" + kelias, method=metodas)
    if raktas: uzkl.add_header("Authorization", "Bearer " + raktas)
    try:
        with urllib.request.urlopen(uzkl) as r: return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()

def ok(pa):
    patikrinta.append(pa)

with sync_playwright() as pw:
    nar = pw.chromium.launch()
    p = nar.new_page(viewport={"width": 1280, "height": 800})
    p.on("console", lambda m: m.type == "error" and klaidos.append(m.text))
    p.on("pageerror", lambda e: klaidos.append("pageerror: " + str(e)))
    zingsnis = ""
    try:
        # ================= Svečias
        zingsnis = "Peržiūrėti kursą"
        p.goto(URL + "/"); matosi(p, "Sveiki atvykę"); foto(p, "pagrindinis_svecias")
        p.goto(URL + "/kursai"); matosi(p, "Programavimo pagrindai su Python"); foto(p, "kursu_sarasas")
        p.click("text=Filtruoti"); p.select_option("#filtras-kategorija", label="Kulinarija"); foto(p, "filtravimas")
        p.click("text=Taikyti"); matosi(p, "Itališka virtuvė namuose")
        expect(p.get_by_text("Programavimo pagrindai su Python")).to_have_count(0)
        p.goto(URL + "/kursai/2"); matosi(p, "Reikalavimai (kursai, kuriuos reikia būti baigus)"); foto(p, "kurso_aprasas_svecias")
        ok("Peržiūrėti kursą")

        zingsnis = "Patikrinti sertifikatą (kodu ir QR nuoroda)"
        p.goto(URL + "/sertifikatas"); p.fill("#kodas", "NDL-0000"); p.click("text=Tikrinti"); matosi(p, "negaliojantis")
        p.goto(URL + "/sertifikatas?kodas=NDL-2026-0042"); matosi(p, "Sertifikatas galioja"); foto(p, "sertifikato_tikrinimas_qr")
        ok("Patikrinti sertifikatą")

        zingsnis = "Registruotis (neaktyvi paskyra → aktyvavimas kodu)"
        p.goto(URL + "/registruotis")
        ins = p.locator("input")
        ins.nth(0).fill("Rasa"); ins.nth(1).fill("Naujokė"); ins.nth(2).fill("rasa@noodle.lt"); ins.nth(4).fill("Slaptas123")
        p.click("button:has-text('IT')"); p.click("button:has-text('Kalbos')"); foto(p, "registracija")
        p.click("text=Registruotis >> nth=-1"); p.wait_for_url(re.compile("kodas"))
        # Paskyra sukurta, bet neaktyvi – prisijungti negalima
        p.goto(URL + "/prisijungti"); p.fill("#pastas", "rasa@noodle.lt"); p.fill("#slaptazodis", "Slaptas123"); p.click("button[type=submit]")
        matosi(p, "Paskyra neaktyvuota"); foto(p, "prisijungimas_neaktyvi")
        p.click("text=Įvesti patvirtinimo kodą"); p.fill("#kodas", "000000"); p.click("button:has-text('Patvirtinti')"); matosi(p, "Neteisingas")
        p.fill("#kodas", kodas_is_zurnalo()); foto(p, "kodo_ivedimas"); p.click("button:has-text('Patvirtinti')")
        p.wait_for_url(re.compile(r"#/$")); matosi(p, "Sveiki, Rasa")
        ok("Registruotis")

        zingsnis = "Atsijungti (sesija panaikinama serveryje)"
        raktas = p.evaluate("localStorage.getItem('noodle-raktas')")
        atsijungti(p); matosi(p, "Sveiki atvykę")
        assert api("/auth/as", raktas)[0] == 401, "po atsijungimo raktas turi nebegalioti"
        ok("Atsijungti")

        # ================= Studentas
        zingsnis = "Prisijungti"
        p.goto(URL + "/prisijungti"); p.fill("#pastas", "jonas@noodle.lt"); p.fill("#slaptazodis", "blogas"); p.click("button[type=submit]")
        matosi(p, "Neteisingas el. paštas"); foto(p, "prisijungimas_klaida")
        prisijungti(p, "jonas@noodle.lt"); foto(p, "pagrindinis_studentas")
        ok("Prisijungti")

        zingsnis = "Rekomenduoti kursą + kurso reikalavimai"
        p.goto(URL + "/rekomendacijos"); matosi(p, "atitinka jūsų pomėgius"); foto(p, "rekomendacijos")
        p.click("text=Duomenų bazės ir SQL"); p.click("text=Registruotis į kursą"); matosi(p, "Pirmiausia reikia baigti kursus")
        foto(p, "kurso_reikalavimai_neivykdyti")
        p.goto(URL + "/kursai/3"); p.click("text=Registruotis į kursą"); matosi(p, "Užsiregistravote")
        ok("Rekomenduoti kursą")

        zingsnis = "Peržiūrėti profilį (savo ir kito naudotojo)"
        p.goto(URL + "/kursai/1"); p.click("a:has-text('Rūta Kazlauskienė')"); matosi(p, "Kontaktiniai duomenys paslėpti")
        expect(p.get_by_text("ruta@noodle.lt")).to_have_count(0); foto(p, "profilis_kito")
        p.goto(URL + "/profilis"); matosi(p, "jonas@noodle.lt"); foto(p, "profilis")
        ok("Peržiūrėti profilį")

        zingsnis = "Redaguoti profilį (nuotrauka, el. paštas su kodu)"
        p.click("text=Redaguoti profilį"); matosi(p, "Profilio redagavimas")
        from PIL import Image
        Image.new("RGB", (120, 120), (90, 120, 220)).save("/tmp/nuotrauka.png")
        p.set_input_files("#nuotrauka", "/tmp/nuotrauka.png"); matosi(p, "Nuotrauka atnaujinta")
        p.locator("input[type=email]").fill("jonas.p@noodle.lt"); foto(p, "profilio_redagavimas")
        p.click("text=Išsaugoti"); p.wait_for_url(re.compile("kodas")); p.fill("#kodas", kodas_is_zurnalo()); p.click("button:has-text('Patvirtinti')")
        p.wait_for_url(re.compile("profilis")); matosi(p, "jonas.p@noodle.lt")
        expect(p.locator("img[src*='/nuotrauka']")).to_have_count(1)
        ok("Redaguoti profilį")

        zingsnis = "Spręsti testą (DI nepasiekiamas → rankiniam vertinimui)"
        p.goto(URL + "/mano-kursai"); foto(p, "mano_kursai_studentas")
        p.goto(URL + "/kursai/1/uzsiemimai"); matosi(p, "Duomenų tipų testas"); foto(p, "uzsiemimai_studentas")
        eilute(p, "Duomenų tipų testas").locator("text=Spręsti testą").click(); matosi(p, "Koks yra reikšmės 3.14 tipas?")
        p.check("text=float"); p.check("label:has-text('tuple')"); p.check("label:has-text('str') >> nth=-1")
        p.fill("textarea", "Sąrašas yra keičiamas, o kortežas nekeičiamas; sąrašas rašomas laužtiniais skliaustais")
        foto(p, "testo_sprendimas")
        p.click("text=Pateikti atsakymus"); p.wait_for_url(re.compile("rezultatai"))
        ok("Spręsti testą")

        zingsnis = "Peržiūrėti testo įvertinimą"
        matosi(p, "Bendras balas"); matosi(p, "atsakymą įvertins dėstytojas"); foto(p, "testo_rezultatai")
        p.goto(URL + "/kursai/1/uzsiemimai")
        expect(eilute(p, "Duomenų tipų testas").locator("text=Spręsti testą (0 band.)")).to_be_visible()
        ok("Peržiūrėti testo įvertinimą")

        zingsnis = "Spręsti testą (pasibaigus laikui bandymas nutraukiamas ir pranešama)"
        p.goto(URL + "/kursai/1/testai/1"); matosi(p, "Bandymas Nr.")
        p.locator("input[type=radio]").first.check()
        # Bandymas „pasendinamas“ taip, kad lieka ~5 s; laikmačiui pasibaigus atsakymai nevertinami
        subprocess.run(["psql", "-h", "localhost", "-U", "postgres", "noodle", "-c",
            "update testo_bandymas set pradzios_laikas = pradzios_laikas - interval '14 minutes 55 seconds' "
            "where id_testo_bandymas = (select max(id_testo_bandymas) from testo_bandymas)"],
            env={**os.environ, "PGPASSWORD": "postgres"}, check=True, capture_output=True)
        p.reload(); matosi(p, "Bandymas Nr.")
        expect(p.get_by_text("Laikas baigėsi – bandymas nutrauktas")).to_be_visible(timeout=20000)
        expect(p.get_by_text("Pateikti atsakymus")).to_have_count(0); foto(p, "testo_laikas_baigesi")
        p.click("text=Grįžti į kurso užsiėmimus"); matosi(p, "Duomenų tipų testas")
        ok("Spręsti testą (laikas pasibaigęs)")

        zingsnis = "Pateikti užduotį"
        p.click("text=Atidaryti užduotį >> nth=1"); matosi(p, "Daugybos lentelė")
        open("/tmp/daugyba.py", "w").write("for i in range(1, 11):\n    print(*[i * j for j in range(1, 11)])\n")
        p.set_input_files("input[type=file]", "/tmp/daugyba.py"); foto(p, "uzduoties_langas")
        p.click("button:has-text('Pateikti')"); matosi(p, "Sprendimas pateiktas"); foto(p, "uzduotis_pateikta")
        ok("Pateikti užduotį")

        zingsnis = "Peržiūrėti pažangą"
        p.goto(URL + "/pazanga"); matosi(p, "Baigta užsiėmimų"); matosi(p, "Praleistas laikas"); foto(p, "pazanga")
        ok("Peržiūrėti pažangą")

        zingsnis = "Peržiūrėti lyderių lentelę (kurso ir platformos)"
        p.goto(URL + "/lyderiai"); matosi(p, "(jūs)"); matosi(p, "šiame kurse surinkusių"); foto(p, "lyderiai_kurso")
        p.select_option("select", label="Visa platforma"); matosi(p, "platformos studentų"); foto(p, "lyderiai_platformos")
        # Paspaudus kito studento vardą atidaromas jo profilis be el. pašto, telefono ir sertifikatų kodų
        p.locator("tbody tr:not(.bg-primary\\/10) a").first.click(); matosi(p, "Kontaktiniai duomenys paslėpti"); foto(p, "lyderiai_profilis")
        expect(p.get_by_text("El. paštas:")).to_have_count(0); expect(p.get_by_text("Telefonas:")).to_have_count(0)
        expect(p.locator("main").get_by_text(re.compile(r"@"))).to_have_count(0)
        expect(p.locator("span.font-mono")).to_have_count(0)
        ok("Peržiūrėti lyderių lentelę")
        atsijungti(p)

        # ================= Dėstytojas
        prisijungti(p, "ruta@noodle.lt")
        zingsnis = "Rolių hierarchija: dėstytojas atlieka studento veiksmą"
        p.goto(URL + "/kursai/4"); p.click("text=Registruotis į kursą"); matosi(p, "Užsiregistravote")
        p.goto(URL + "/mano-kursai"); matosi(p, "Kursai, į kuriuos užsiregistravau"); matosi(p, "Automobilio priežiūros ABC"); foto(p, "mano_kursai_destytojas")
        ok("Rolių hierarchija")

        zingsnis = "Sukurti kursą (su reikalavimais)"
        p.click("text=Sukurti kursą"); ins = p.locator("input")
        ins.nth(0).fill("Algoritmai ir duomenų struktūros"); p.locator("textarea").nth(0).fill("Rikiavimas, paieška, medžiai ir grafai praktiškai.")
        p.locator("label:has-text('Programavimo pagrindai su Python') input").check()
        p.click("button:has-text('IT')"); p.locator("textarea").nth(1).fill("Rikiavimo algoritmai\nMedžiai"); foto(p, "kurso_kurimas")
        p.click("text=Sukurti ir pateikti"); p.wait_for_url(re.compile("mano-kursai$")); matosi(p, "Algoritmai ir duomenų struktūros")
        ok("Sukurti kursą")

        zingsnis = "Redaguoti kursą"
        p.locator("tr", has_text="Algoritmai").locator("text=Redaguoti").click(); matosi(p, "Kurso redagavimas")
        p.locator("input").nth(0).fill("Algoritmai ir duomenų struktūros (2026)"); foto(p, "kurso_redagavimas")
        p.click("text=Išsaugoti pakeitimus"); p.wait_for_url(re.compile("mano-kursai$")); matosi(p, "Algoritmai ir duomenų struktūros (2026)")
        ok("Redaguoti kursą")

        zingsnis = "Įkelti mokomąją medžiagą (užsiėmimas pasirenkamas sąraše; tinkama / netinkama, tekstinė)"
        p.goto(URL + "/kursai/1/uzsiemimai")
        expect(p.get_by_role("link", name="Įkelti medžiagą")).to_have_count(0)  # bendro mygtuko viršuje nėra
        p.fill("#naujas-uzsiemimas", "Funkcijos"); p.click("text=Pridėti užsiėmimą"); matosi(p, "Užsiėmimas pridėtas"); matosi(p, "4. Funkcijos")
        p.locator("a:has-text('Medžiaga')").nth(0).click(); matosi(p, "Dabartinė medžiaga")
        open("/tmp/ivadas.md", "w").write("# Įvadas\n\nPython – interpretuojama programavimo kalba.\n")
        p.set_input_files("input[type=file]", "/tmp/ivadas.md"); p.click("button:has-text('Įkelti')"); matosi(p, "Medžiaga įkelta"); foto(p, "medziagos_ikelimas")
        p.set_input_files("input[type=file]", "/tmp/daugyba.py"); p.click("button:has-text('Įkelti')"); matosi(p, "Netinkamas failo formatas")
        p.goto(URL + "/kursai/1/uzsiemimai"); p.click("text=Skaityti"); matosi(p, "interpretuojama programavimo kalba")
        ok("Įkelti mokomąją medžiagą")

        zingsnis = "Sukurti testą (4 klausimų rūšys)"
        foto(p, "uzsiemimai_destytojas")
        p.locator("a:has-text('Testas')").nth(2).click(); matosi(p, "Naujas testas")
        p.locator("input").nth(0).fill("Ciklų testas")
        p.locator("input").nth(6).fill("Kiek kartų įvykdomas range(3) ciklas?")
        p.locator("textarea").nth(0).fill("2\n3\n4"); p.locator("input").nth(8).fill("2")
        p.click("text=Pridėti klausimą"); p.locator("input").nth(9).fill("Kuriuos ciklus turi Python?")
        p.locator("select").nth(1).select_option("keli"); p.locator("textarea").nth(1).fill("for\nwhile\nrepeat"); p.locator("input").nth(11).fill("1, 2")
        p.click("text=Pridėti klausimą"); p.locator("input").nth(12).fill("Ciklas while gali niekada neįvykti.")
        p.locator("select").nth(2).select_option("tiesa")
        p.click("text=Pridėti klausimą"); p.locator("input").nth(14).fill("Kam naudojamas while ciklas?")
        p.locator("select").nth(4).select_option("atviras"); p.locator("textarea").last.fill("Kartoti veiksmus, kol sąlyga teisinga")
        foto(p, "testo_kurimas")
        p.click("text=Išsaugoti testą"); p.wait_for_url(re.compile("uzsiemimai$")); matosi(p, "Testas sėkmingai sukurtas"); matosi(p, "Ciklų testas")
        foto(p, "testas_sukurtas")
        ok("Sukurti testą")

        zingsnis = "Redaguoti testą (galima / negalima)"
        eilute(p, "Ciklų testas").locator("text=Redaguoti").click(); matosi(p, "Testo redagavimas")
        expect(p.locator("select").nth(1)).to_have_value("keli"); expect(p.locator("select").nth(2)).to_have_value("tiesa")
        p.locator("input").nth(4).fill("15"); foto(p, "testo_redagavimas"); p.click("text=Išsaugoti testą"); p.wait_for_url(re.compile("uzsiemimai$"))
        matosi(p, "Testas sėkmingai atnaujintas")
        # Jau spręsto testo redagavimo langas neatidaromas – klaida rodoma užsiėmimų sąraše
        eilute(p, "Duomenų tipų testas").locator("text=Redaguoti").click(); matosi(p, "Testo redaguoti negalima")
        expect(p.get_by_text("Testas sėkmingai atnaujintas")).to_have_count(0)
        assert p.url.endswith("/uzsiemimai"), "redagavimo langas neturi būti atidarytas"
        foto(p, "testo_redagavimas_negalima")
        ok("Redaguoti testą")

        zingsnis = "Peržiūrėti testo įvertinimą (dėstytojas: visi studentai, rankinis vertinimas)"
        p.goto(URL + "/kursai/1/testai/1/rezultatai"); matosi(p, "Visų kurso studentų bandymai")
        verte = p.locator("select option", has_text="Paulius Urbonas").first.get_attribute("value")
        p.select_option("select", verte)
        matosi(p, "Laukia dėstytojo vertinimo")
        p.locator("input[placeholder=Balas]").last.fill("2"); foto(p, "testo_rezultatai_destytojas")
        p.click("button:has-text('Įvertinti')"); matosi(p, "Atsakymas įvertintas")
        ok("Peržiūrėti testo įvertinimą (dėstytojas)")

        zingsnis = "Šalinti testą (testas pašalinamas kartu su bandymais)"
        p.goto(URL + "/kursai/1/uzsiemimai")
        ivado_id = re.search(r"/testai/(\d+)/rezultatai", eilute(p, "Įvado testas").inner_html()).group(1)
        eilute(p, "Įvado testas").locator("text=Šalinti").click(); matosi(p, "Kartu bus pašalinti"); foto(p, "salinimo_patvirtinimas")
        dialogo_salinti(p); matosi(p, "Testas sėkmingai pašalintas")
        expect(p.get_by_text("Įvado testas")).to_have_count(0)
        raktas = p.evaluate("localStorage.getItem('noodle-raktas')")
        assert api(f"/testai/{ivado_id}/rezultatai", raktas)[0] == 404, "pašalinto testo rezultatai neturi būti pasiekiami"
        ok("Šalinti testą")

        zingsnis = "Sukurti užduotį"
        p.goto(URL + "/kursai/1/uzsiemimai")
        p.locator("a:has-text('Užduotis')").nth(0).click(); matosi(p, "Nauja užduotis")
        p.locator("input").nth(0).fill("Funkcijų užduotis"); p.locator("textarea").fill("Parašykite funkciją, kuri grąžina didžiausią sąrašo elementą."); foto(p, "uzduoties_kurimas")
        p.click("text=Išsaugoti"); p.wait_for_url(re.compile("uzsiemimai$")); matosi(p, "Funkcijų užduotis")
        ok("Sukurti užduotį")

        zingsnis = "Redaguoti užduotį"
        eilute(p, "Skaičiuotuvas").locator("text=Redaguoti").click(); matosi(p, "Užduoties redagavimas"); foto(p, "uzduoties_redagavimas")
        p.click("text=Išsaugoti"); p.wait_for_url(re.compile("uzsiemimai$")); matosi(p, "Užduotis sėkmingai atnaujinta")
        ok("Redaguoti užduotį")

        zingsnis = "Šalinti užduotį (yra sprendimų / nėra)"
        eilute(p, "Skaičiuotuvas").locator("text=Šalinti").click(); dialogo_salinti(p); matosi(p, "šalinti negalima"); foto(p, "salinimas_atmestas")
        p.keyboard.press("Escape")
        eilute(p, "Funkcijų užduotis").locator("text=Šalinti").click(); dialogo_salinti(p); matosi(p, "Užduotis pašalinta")
        ok("Šalinti užduotį")

        zingsnis = "Įvertinti užduotį (DI su kriterijais → nepasiekiamas → rankinis)"
        eilute(p, "Skaičiuotuvas").locator("text=Sprendimai").click(); matosi(p, "Jonas Petraitis"); foto(p, "sprendimu_sarasas")
        p.locator("tr", has_text="Jonas Petraitis").locator("text=Vertinti").click(); matosi(p, "Vertinimas")
        p.fill("#kriterijai", "Veikia su visais skaičiais – 6 t., dalybos iš nulio patikrinimas – 4 t.")
        p.click("text=Gauti DI pasiūlymą"); matosi(p, "DI nepasiekiamas")
        p.fill("#balas", "11"); p.click("text=Patvirtinti įvertinimą"); matosi(p, "Balas turi būti nuo 0 iki 10")
        p.fill("#balas", "8"); p.locator("textarea").last.fill("Veikia, bet trūksta dalybos iš nulio patikrinimo."); foto(p, "sprendimo_vertinimas")
        p.click("text=Patvirtinti įvertinimą"); p.wait_for_url(re.compile("sprendimai$")); matosi(p, "Sprendimas sėkmingai įvertintas"); matosi(p, "8 / 10")
        ok("Įvertinti užduotį")

        zingsnis = "Įvertinti užduotį (sprendimas su failu – DI neleidžiamas, tik rankinis; laiškas nesiunčiamas)"
        p.goto(URL + "/kursai/1/uzsiemimai")
        eilute(p, "Daugybos lentelė").locator("text=Sprendimai").click(); matosi(p, "Jonas Petraitis")
        p.locator("tr", has_text="Jonas Petraitis").locator("text=Vertinti").click(); matosi(p, "Vertinimas"); matosi(p, "daugyba.py")
        matosi(p, "Pateiktas failas – DI failų nevertina"); foto(p, "sprendimo_vertinimas_failas")
        expect(p.get_by_role("button", name="Su DI pagalba")).to_be_disabled()
        expect(p.get_by_text("Gauti DI pasiūlymą")).to_have_count(0)
        p.fill("#balas", "9"); p.click("text=Patvirtinti įvertinimą"); p.wait_for_url(re.compile("sprendimai$")); matosi(p, "Sprendimas sėkmingai įvertintas")
        assert "Užduotis įvertinta" not in open(ZURNALAS, encoding="utf-8").read(), "įvertinus užduotį laiškas neturėtų būti siunčiamas"
        ok("Įvertinti užduotį (failas – tik rankiniu būdu, be laiško)")

        zingsnis = "Peržiūrėti kurso statistiką"
        p.goto(URL + "/mano-kursai/1/statistika"); matosi(p, "Sunkiausi užsiėmimai"); matosi(p, "Sunkiausi testų klausimai"); foto(p, "kurso_statistika")
        expect(p.get_by_text("Įvado testas")).to_have_count(0)  # pašalintas testas statistikoje neskaičiuojamas
        ok("Peržiūrėti kurso statistiką")
        atsijungti(p)

        # ================= Studentas sprendžia naują testą su visomis klausimų rūšimis
        zingsnis = "Spręsti testą (4 klausimų rūšys)"
        prisijungti(p, "lukas@noodle.lt")
        p.goto(URL + "/kursai/1/uzsiemimai")
        eilute(p, "Ciklų testas").locator("text=Spręsti testą").click(); matosi(p, "Kiek kartų įvykdomas range(3) ciklas?")
        p.get_by_label("3", exact=True).check(); p.get_by_label("for", exact=True).check(); p.get_by_label("while", exact=True).check()
        p.get_by_label("Tiesa", exact=True).check(); p.fill("textarea", "Kai veiksmus reikia kartoti, kol tenkinama sąlyga")
        foto(p, "testo_sprendimas_rusys")
        p.click("text=Pateikti atsakymus"); p.wait_for_url(re.compile("rezultatai")); matosi(p, "Bendras balas")
        atsijungti(p)
        ok("Spręsti testą (4 rūšys)")

        # ================= Administratorius
        prisijungti(p, "admin@noodle.lt")
        zingsnis = "Patvirtinti kursą"
        p.goto(URL + "/admin"); matosi(p, "Platformos statistika"); foto(p, "administravimas")
        p.click("text=Kursai, laukiantys patvirtinimo"); matosi(p, "Algoritmai"); foto(p, "laukiantys_kursai")
        p.locator("tr", has_text="Algoritmai").locator("text=Peržiūrėti").click(); matosi(p, "Kurso patvirtinimas"); foto(p, "kurso_patvirtinimas")
        laiskai_pries = open(ZURNALAS, encoding="utf-8").read().count("Kurso patvirtinimas")
        p.click("button:has-text('Patvirtinti')"); p.wait_for_url(re.compile("laukiantys")); matosi(p, "patvirtintas ir paskelbtas")
        foto(p, "kursas_patvirtintas")
        p.locator("tr", has_text="Muzikos teorija").locator("text=Peržiūrėti").click()
        p.click("text=Grąžinti taisyti"); p.wait_for_url(re.compile("laukiantys")); matosi(p, "grąžintas taisyti")
        assert open(ZURNALAS, encoding="utf-8").read().count("Kurso patvirtinimas") == laiskai_pries, "laiškas neturi būti siunčiamas"
        ok("Patvirtinti kursą")

        zingsnis = "Rolių hierarchija: administratorius atlieka studento veiksmą"
        raktas = p.evaluate("localStorage.getItem('noodle-raktas')")
        assert json.loads(api("/kursai/4/uzsiemimai", raktas)[1])["studentoVaizdas"] is False
        p.goto(URL + "/kursai/4"); p.click("text=Registruotis į kursą"); matosi(p, "Užsiregistravote")
        assert json.loads(api("/kursai/4/uzsiemimai", raktas)[1])["studentoVaizdas"] is True, "užsiregistravęs administratorius turi matyti studento vaizdą"
        ok("Rolių hierarchija (administratorius)")

        zingsnis = "Dėstytojo patvirtinimas ir Šalinti profilį"
        p.goto(URL + "/admin/naudotojai"); matosi(p, "Neaktyvi paskyra")
        p.locator("tr", has_text="Lukas Stankus").locator("text=Patvirtinti dėstytoju").click(); matosi(p, "patvirtintas dėstytoju")
        foto(p, "naudotoju_sarasas")
        p.locator("tr", has_text="Administratorius").first.locator("text=Šalinti").is_disabled()
        p.locator("tr", has_text="Gabija").locator("text=Šalinti").click(); dialogo_salinti(p); matosi(p, "Naudotojas pašalintas")
        uzkl = urllib.request.Request("http://localhost:3000/api/auth/prisijungimas", method="POST",
            data=json.dumps({"elektroninis_pastas": "tomas@noodle.lt", "slaptazodis": "Noodle2026"}).encode(), headers={"Content-Type": "application/json"})
        tomo_raktas = json.loads(urllib.request.urlopen(uzkl).read())["raktas"]
        p.locator("tr", has_text="Tomas Jonaitis").locator("text=Šalinti").click(); matosi(p, "bus archyvuoti"); foto(p, "profilio_salinimas")
        dialogo_salinti(p); matosi(p, "archyvuota kursų: 1")
        assert api("/auth/as", tomo_raktas)[0] == 401, "pašalinto naudotojo raktas turi nebegalioti"
        # Archyvuotas kursas niekam nebematomas (administratorius ir Rūta į jį buvo užsiregistravę)
        assert api("/kursai/4", raktas)[0] == 404
        assert all(k["id_kursas"] != 4 for k in json.loads(api("/mano-kursai", raktas)[1])["uzsiregistruota"])
        p.goto(URL + "/kursai"); expect(p.get_by_text("Automobilio priežiūros ABC")).to_have_count(0)
        log = open(ZURNALAS, encoding="utf-8").read()
        assert "Noodle paskyra pašalinta" in log, "turi būti išsiųstas pranešimas apie pašalinimą"
        ok("Šalinti profilį")

        zingsnis = "Skirti apdovanojimus"
        p.goto(URL + "/admin/apdovanojimai"); p.click("text=Paleisti apdovanojimų skyrimą"); matosi(p, "Suteikta naujų apdovanojimų"); foto(p, "apdovanojimai")
        ok("Skirti apdovanojimus")

        zingsnis = "Nustatyti rizikos studentus"
        p.goto(URL + "/admin/rizika"); p.select_option("select", label="Programavimo pagrindai su Python"); matosi(p, "Mantas Bružas")
        p.locator("tr", has_text="Mantas").locator("input").check(); p.click("text=Įspėti pažymėtus"); matosi(p, "Išsiųsta įspėjimų: 1"); foto(p, "rizikos_studentai")
        p.select_option("select", label="Itališka virtuvė namuose"); matosi(p, "Rizikos studentų nėra")
        ok("Nustatyti rizikos studentus")

        zingsnis = "Išduoti sertifikatą (reikalavimai neįvykdyti / PDF su QR)"
        p.goto(URL + "/admin/sertifikatai"); matosi(p, "Lukas Stankus")
        raktas = p.evaluate("localStorage.getItem('noodle-raktas')")
        dalyviai = json.loads(api("/sertifikatai/dalyviai", raktas)[1])["dalyviai"]
        jonas = [d for d in dalyviai if d["studentas"] == "Jonas Petraitis" and d["kursas"].startswith("Programavimo")][0]
        assert jonas["baigtumo_procentas"] < 100, "pridėjus testą baigtumas turi būti perskaičiuotas"
        p.locator("tr", has_text="Jonas Petraitis").filter(has_text="Programavimo pagrindai").locator("button", has_text="Išduoti").click(); matosi(p, "Kurso reikalavimai neįvykdyti")
        p.locator("tr", has_text="Lukas Stankus").locator("button", has_text="Išduoti").first.click(); matosi(p, "Sertifikatas išduotas ir išsiųstas studentui")
        foto(p, "sertifikato_isdavimas")
        kodas = re.search(r"Kodas: (NDL-[\w-]+)", p.content()).group(1)
        busena, pdf = api(f"/sertifikatai/{kodas}/pdf", raktas)
        assert busena == 200 and pdf[:4] == b"%PDF", "PDF turi būti sugeneruotas"
        open(f"{EKR}/sertifikatas.pdf", "wb").write(pdf)
        assert "sertifikatas-" + kodas + ".pdf" in open(ZURNALAS, encoding="utf-8").read(), "PDF turi būti išsiųstas laiške"
        ok("Išduoti sertifikatą")
        atsijungti(p)
        print("VISI SCENARIJAI PRAĖJO:", len(patikrinta))
    except Exception as e:
        print("KLAIDA žingsnyje:", zingsnis, "\n", str(e)[:1500])
        p.screenshot(path=f"{EKR}/KLAIDA.png", full_page=True)
    print("Patikrinta:", ", ".join(patikrinta))
    print("Naršyklės klaidos (tyčiniai neigiami atvejai grąžina 4xx/5xx):", len(klaidos))
    for k in klaidos:
        if "status of" not in k: print("  NETIKĖTA:", k)
    nar.close()
