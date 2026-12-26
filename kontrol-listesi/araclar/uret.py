"""Bina kontrol formlarını üretir: python3 araclar/uret.py"""
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.cell.rich_text import CellRichText, TextBlock
from openpyxl.cell.text import InlineFont

CIKTI = Path(__file__).resolve().parent.parent / "bina-kontrol-formlari.xlsx"
KATLAR = ["-1. KAT", "0. KAT", "1. KAT", "2. KAT"]
KOYU, ORTA, ACIK, GRI = "1F3044", "DCE3EA", "F3F5F7", "5A6570"
EH = ("☐ Evet  ☐ Hayır", "☒ Evet  ☐ Hayır", "☐ Evet  ☒ Hayır", "–")
ince, kalin = Side(style="thin", color="8A949E"), Side(style="medium", color=KOYU)
KUTU = Border(left=ince, right=ince, top=ince, bottom=ince)

SAYILAN = ["Cam", "Avize", "Tablo", "Perde", "Obje", "Çiçek (saksı)", "Halı",
           "Gümüş parça", "Pirinç parça", "Kapı", "Havalandırma kapağı"]
# (soru, nasıl bakılır, tür)  tür: "eh" evet/hayır, "as" asansör, diğerleri sayılan kalem
HAFTALIK = [
 ("A", "GÜVENLİK VE GEÇİŞ ALANLARI", [
  ("Yangın merdivenleri", [
   ("Merdiven ve kapı önü tamamen boş mu?", "Koli, sandalye, çöp gibi hiçbir eşya olmamalı.", "eh"),
   ("Kapı kilitsiz mi, kolay açılıyor mu?", "Kapıyı kendiniz açıp kapatın.", "eh"),
   ("Bütün ışıklar yanıyor mu?", "Merdivende yürüyerek bakın.", "eh"),
   ("Basamaklar temiz mi?", "Toz, çöp ve leke olmamalı.", "eh")]),
  ("Asansörler", [
   ("Kat kapısı ve düğmesi temiz, çalışıyor mu?", "Düğmeye basın, asansörün gelmesini bekleyin.", "eh"),
   ("Kabin temiz mi, ışık ve düğmeler çalışıyor mu?", "0. kat sorumlusu doldurur: her asansöre binip bakın.", "as")]),
  ("Koridorlar", [("Zemin, köşeler ve süpürgelikler temiz mi?", "Koridoru baştan sona yürüyün.", "eh")]),
  ("Merdiven korkulukları", [
   ("Tozsuz ve lekesiz mi?", "Elinizi korkuluk boyunca gezdirin.", "eh"),
   ("Sağlam mı?", "Elinizle tutup yoklayın. Sallanıyorsa Hayır.", "eh")])]),
 ("B", "CAM, AYDINLATMA VE BALKON", [
  ("Camlar", [("Kaç cam kirli?", "Leke, toz veya parmak izi varsa kirli sayılır.", "Cam")]),
  ("Avizeler", [
   ("Kaç avize tozlu?", "Işığı açıp alttan bakın.", "Avize"),
   ("Kaç avizede yanmayan ampul var?", "Bir ampul bile yanmıyorsa o avizeyi sayın.", "Avize")]),
  ("Balkonlar", [
   ("Zemin ve korkuluk temiz mi?", "Yaprak, toz ve kuş pisliği olmamalı.", "eh"),
   ("Su gideri açık mı?", "Bir bardak su dökün. Su birikirse Hayır.", "eh")])]),
 ("C", "DEKORASYON VE BİTKİLER", [
  ("Tablolar", [("Kaç tablo tozlu, eğri veya hasarlı?", "Çerçevenin üst kenarına da bakın.", "Tablo")]),
  ("Perdeler", [("Kaç perde lekeli veya kancası kopuk?", "Perdeyi sonuna kadar açıp kapatın.", "Perde")]),
  ("Objeler", [
   ("Kaç obje tozlu?", "Vazo, heykel, biblo gibi süs eşyaları.", "Obje"),
   ("Kaç obje kırık veya eksik?", "Sayın, Toplam ile karşılaştırın.", "Obje")]),
  ("Çiçekler", [
   ("Toprağı kuru olanlar sulandı mı?", "Toprağa parmağınızla dokunun. Kuru yoksa Evet.", "eh"),
   ("Kaç çiçek solmuş veya kurumuş?", "Sararan yaprağı olanları da sayın.", "Çiçek (saksı)")])]),
]
AYLIK = [
 ("A", "HALI VE PERDE", [
  ("Halılar", [
   ("Kaç halı lekeli veya kirli?", "Yıkanması gerekenleri sayın.", "Halı"),
   ("Kaç halı yırtık, sökük veya kenarı kalkık?", "Ayağa takılabilecek kenarları da sayın.", "Halı")]),
  ("Perdeler", [
   ("Kaç perdenin yıkanması gerekiyor?", "Leke, sararma veya koku varsa sayın.", "Perde"),
   ("Kaç perdenin rayı, kancası veya dikişi bozuk?", "Perdeyi sonuna kadar açıp kapatın.", "Perde")])]),
 ("B", "GÜMÜŞ VE PİRİNÇ", [
  ("Gümüşler", [
   ("Bütün gümüşler bu ay parlatıldı mı?", "Bir parça bile kaldıysa Hayır.", "eh"),
   ("Kaç parça hâlâ kararmış duruyor?", "Parlatma bittikten sonra ışıkta bakın.", "Gümüş parça"),
   ("Kaç parça eksik veya hasarlı?", "Sayın, Toplam ile karşılaştırın.", "Gümüş parça")]),
  ("Pirinçler", [
   ("Bütün pirinçlerin bakımı bu ay yapıldı mı?", "Bir parça bile kaldıysa Hayır.", "eh"),
   ("Kaç parça hâlâ kararmış veya lekeli?", "Bakım bittikten sonra ışıkta bakın.", "Pirinç parça")])]),
 ("C", "KAPI VE HAVALANDIRMA", [
  ("Kapılar", [
   ("Kaç kapı kirli?", "Kapının iki yüzüne ve koluna bakın.", "Kapı"),
   ("Kaç kapı zor açılıyor, sürtüyor veya ses yapıyor?", "Her kapıyı bir kez açıp kapatın.", "Kapı"),
   ("Kaç kapının kolu, kilidi veya menteşesi bozuk?", "Kolu indirin, kilidi deneyin.", "Kapı")]),
  ("Havalandırma panoları", [
   ("Bütün kapakların tozu bu ay alındı mı?", "Tavandaki ve duvardaki hava kapakları.", "eh"),
   ("Kaç kapak gevşek, kırık veya hâlâ tozlu?", "Elektrik panolarını açmayın.", "Havalandırma kapağı")])]),
]

wb = Workbook(); wb.remove(wb.active)

def yaz(ws, alan, v=None, b=False, s=9, renk="000000", zemin=None, h="left", kutu=True, i=False):
    """Alanı birleştirip yazar, kenarlığı bütün hücrelere uygular."""
    if ":" in alan: ws.merge_cells(alan)
    hucreler = ws[alan] if ":" in alan else ((ws[alan],),)
    for sat in hucreler:
        for c in sat:
            if kutu: c.border = KUTU
            if zemin: c.fill = PatternFill("solid", fgColor=zemin)
    c = hucreler[0][0]
    if v is not None: c.value = v
    c.font = Font(name="Arial", size=s, bold=b, color=renk, italic=i)
    c.alignment = Alignment(horizontal=h, vertical="center", wrap_text=True, indent=1 if h == "left" and kutu else 0)
    return c

def sayfa(ad, genislik, son, yon="portrait"):
    ws = wb.create_sheet(ad)
    for k, g in zip("ABCDEFGHIJKLMN", genislik): ws.column_dimensions[k].width = g
    ws.sheet_view.showGridLines = False
    p = ws.page_setup; p.paperSize = 9; p.orientation = yon; p.fitToWidth = 1; p.fitToHeight = 1
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    m = ws.page_margins; m.left = m.right = .35; m.top = .35; m.bottom = .45; m.header = m.footer = .2
    ws.print_options.horizontalCentered = True
    return ws

def baslik(ws, son, ad, alt):
    ws.row_dimensions[1].height = 30; ws.row_dimensions[2].height = 17
    yaz(ws, f"A1:{son}1", ad, True, 15, "FFFFFF", KOYU, "center", False)
    yaz(ws, f"A2:{son}2", alt, False, 9, "FFFFFF", KOYU, "center", False)

def form(ad, donem, ornek, gruplar, yuk):
    ws = sayfa(ad, [4.5, 15, 41] + [7.8] * 8, "K")
    baslik(ws, "K", f"{'HAFTALIK' if ad == 'Haftalık' else 'AYLIK'} BİNA KONTROL FORMU", "Ön yüz: Kontrol listesi")
    ws.row_dimensions[3].height = 24
    yaz(ws, "A3:B3", donem, True, zemin=ORTA); yaz(ws, "C3", ornek)
    yaz(ws, "D3:E3", "Teslim tarihi", True, zemin=ORTA); yaz(ws, "F3:G3", "__ / __ / ____", h="center")
    yaz(ws, "H3:I3", "Teslim eden", True, zemin=ORTA); yaz(ws, "J3:K3")
    ws.row_dimensions[4].height = 42
    yaz(ws, "A4:K4", "1) Kendi katınızın bütün kutularını doldurun. Boş kutu, kontrol edilmemiş sayılır.\n"
        "2) Sayı sorulan yerde “Sorunlu” kutusuna sayı yazın. Sorun yoksa 0 yazın.   3) O iş katınızda yoksa kutuya çizgi ( – ) koyun.\n"
        "4) “Hayır” dediğiniz veya 0’dan büyük sayı yazdığınız her işi arka yüzdeki Sorun Kaydı’na yazın.", s=8.5, zemin="FFF8E1")
    ws.row_dimensions[5].height = 17; ws.row_dimensions[6].height = 14
    for a, t in (("A5:A6", "No"), ("B5:B6", "İş"), ("C5:C6", "Soru ve nasıl bakılacağı")):
        yaz(ws, a, t, True, 9, "FFFFFF", KOYU, "center")
    ciftler = ["DE", "FG", "HI", "JK"]
    for (x, y), k in zip(ciftler, KATLAR):
        yaz(ws, f"{x}5:{y}5", k, True, 9, "FFFFFF", KOYU, "center")
        yaz(ws, f"{x}6", "Toplam", False, 7.5, zemin=ORTA, h="center"); yaz(ws, f"{y}6", "Sorunlu", True, 7.5, zemin=ORTA, h="center")
    dv = DataValidation(type="list", formula1=f'"{",".join(EH)}"', allow_blank=True, showErrorMessage=True,
                        errorTitle="Seçim", error="Listeden seçin."); ws.add_data_validation(dv)
    r, no = 7, 0
    for harf, gad, isler in gruplar:
        ws.row_dimensions[r].height = 16
        yaz(ws, f"A{r}:K{r}", f"{harf}.  {gad}", True, 9.5, KOYU, ORTA); r += 1
        for isad, sorular in isler:
            no += 1; ilk = r
            for soru, nasil, tur in sorular:
                ws.row_dimensions[r].height = yuk
                c = yaz(ws, f"C{r}")
                c.value = CellRichText(TextBlock(InlineFont(rFont="Arial", sz=9, b=True), soru + "\n"),
                                       TextBlock(InlineFont(rFont="Arial", sz=8, color=GRI), nasil))
                for n, (x, y) in enumerate(ciftler):
                    if tur in ("eh", "as"):
                        v = EH[0] if tur == "eh" else None
                        if tur == "as":
                            yaz(ws, f"{x}{r}:{y}{r}", f"{n+1}. asansör\n{EH[0]}", s=7.5, h="center")
                            d = DataValidation(type="list", allow_blank=True, formula1='"' + ",".join(f"{n+1}. asansör: {e}" for e in EH[1:]) + '"')
                            ws.add_data_validation(d); d.add(f"{x}{r}")
                        else:
                            yaz(ws, f"{x}{r}:{y}{r}", v, s=8, h="center"); dv.add(f"{x}{r}")
                        hedef, kural = f"{x}{r}:{y}{r}", f'ISNUMBER(SEARCH("☒ Hayır",${x}{r}))'
                    else:
                        ref = f"Sayılar!{'BCDE'[n]}{6 + SAYILAN.index(tur)}"
                        yaz(ws, f"{x}{r}", f'=IF({ref}="","",IF({ref}=0,"–",{ref}))', s=9, zemin=ACIK, h="center")
                        yaz(ws, f"{y}{r}", s=10, b=True, h="center")
                        d = DataValidation(type="custom", allow_blank=True, showErrorMessage=True, errorTitle="Sorunlu sayısı",
                            error="0 veya daha büyük tam sayı yazın. Toplamdan büyük olamaz. O iş katta yoksa – yazın.",
                            formula1=f'OR({y}{r}="–",{y}{r}="-",IF(ISNUMBER({y}{r}),AND({y}{r}>=0,{y}{r}=INT({y}{r}),{y}{r}<=IF(ISNUMBER({x}{r}),{x}{r},99999)),FALSE))')
                        ws.add_data_validation(d); d.add(f"{y}{r}")
                        hedef, kural = f"{y}{r}", f"AND(ISNUMBER({y}{r}),{y}{r}>0)"
                    ws.conditional_formatting.add(hedef, FormulaRule(formula=[kural], fill=PatternFill("solid", bgColor="F8D0CC")))
                r += 1
            yaz(ws, f"A{ilk}:A{r-1}" if r - 1 > ilk else f"A{ilk}", no, True, 10, h="center")
            yaz(ws, f"B{ilk}:B{r-1}" if r - 1 > ilk else f"B{ilk}", isad, True, 9.5)
    ws.row_dimensions[r].height = 16
    yaz(ws, f"A{r}:K{r}", "KATI KONTROL EDEN PERSONEL", True, 9.5, KOYU, ORTA); r += 1
    for t, h in (("Adı soyadı", 26), ("Kontrol tarihi", 19), ("İmza", 40)):
        ws.row_dimensions[r].height = h; yaz(ws, f"A{r}:C{r}", t, True)
        for x, y in ciftler: yaz(ws, f"{x}{r}:{y}{r}", "__ / __ / ____" if "tarih" in t else None, s=8.5, h="center")
        r += 1
    ws.print_area = f"A1:K{r-1}"; ws.freeze_panes = "D7"

    # arka yüz
    a = sayfa(ad + " Arka", [5, 20, 10, 42, 19, 13, 17], "G")
    baslik(a, "G", f"{'HAFTALIK' if ad == 'Haftalık' else 'AYLIK'} BİNA KONTROL FORMU", "Arka yüz: Sorun kaydı ve müdür onayı")
    r = 3
    def tablo(ust, kolonlar, adet, yuk, dolu=None):
        nonlocal r
        a.row_dimensions[r].height = 19; yaz(a, f"A{r}:G{r}", ust, True, 9.5, KOYU, ORTA); r += 1
        a.row_dimensions[r].height = 20
        for k, t in zip("ABCDEFG", kolonlar): yaz(a, f"{k}{r}", t, True, 8.5, "FFFFFF", KOYU, "center")
        r += 1
        for n in range(adet):
            a.row_dimensions[r].height = yuk
            for k in "ABCDEFG": yaz(a, f"{k}{r}", h="center" if k in "ACFG" else "left")
            a[f"A{r}"].value = n + 1; a[f"G{r}"].value = EH[0]; dv2.add(f"G{r}"); r += 1
    dv2 = DataValidation(type="list", formula1=f'"{",".join(EH[:3])}"', allow_blank=True); a.add_data_validation(dv2)
    tablo("SORUN KAYDI  (Personel doldurur. Her satıra tek sorun yazın.)",
          ["No", f"İş (örnek: {'Camlar' if ad == 'Haftalık' else 'Halılar'})", "Kat", "Sorun nedir, tam olarak nerede?", "Kime bildirildi?", "Tarih", "Giderildi mi?"], 12, 39)
    a.row_dimensions[r].height = 9; r += 1
    tablo("MÜDÜRÜN YERİNDE KONTROLÜ  (Müdür doldurur. Rastgele 3 iş seçip yerinde bakın.)",
          ["No", "Seçilen iş", "Kat", "Yerinde görülen durum", "Formda yazan", "Tarih", "Form doğru mu?"], 3, 39)
    a.row_dimensions[r].height = 9; r += 1
    a.row_dimensions[r].height = 48; yaz(a, f"A{r}:B{r}", "Müdürün notu", True, zemin=ORTA); yaz(a, f"C{r}:G{r}"); r += 1
    a.row_dimensions[r].height = 9; r += 1
    a.row_dimensions[r].height = 19
    yaz(a, f"A{r}:D{r}", "FORMU TESLİM EDEN", True, 9, KOYU, ORTA, "center"); yaz(a, f"E{r}:G{r}", "TESLİM ALAN MÜDÜR", True, 9, KOYU, ORTA, "center"); r += 1
    for t, h in (("Adı soyadı", 24), ("Tarih", 24), ("İmza", 56)):
        a.row_dimensions[r].height = h
        yaz(a, f"A{r}:B{r}", t, True); yaz(a, f"C{r}:D{r}"); yaz(a, f"E{r}", t, True); yaz(a, f"F{r}:G{r}"); r += 1
    a.print_area = f"A1:G{r-1}"

form("Haftalık", "Hafta (tarih aralığı)", "__ / __ / ____  –  __ / __ / ____", HAFTALIK, 33)
form("Aylık", "Ay / Yıl", "____________ / ______", AYLIK, 42)

s = sayfa("Sayılar", [30, 14, 14, 14, 14], "E")
baslik(s, "E", "KATLARDAKİ TOPLAM SAYILAR", "Müdür bir kez doldurur. Sayılar formlardaki “Toplam” kutularına kendiliğinden gelir.")
s.row_dimensions[3].height = 34
yaz(s, "A3:E3", "Sarı kutulara o katta kaç adet olduğunu yazın. Hiç yoksa 0 yazın. Sayı değişirse burayı güncelleyin.\nFormları yazdırmadan önce bu sayfayı doldurun.", kutu=False)
s.row_dimensions[4].height = 6
for k, t in zip("ABCDE", ["Kalem"] + KATLAR): yaz(s, f"{k}5", t, True, 10, "FFFFFF", KOYU, "center")
s.row_dimensions[5].height = 22
dvs = DataValidation(type="whole", operator="greaterThanOrEqual", formula1="0", allow_blank=True, showErrorMessage=True, error="Tam sayı yazın."); s.add_data_validation(dvs)
for n, k in enumerate(SAYILAN):
    r = 6 + n; s.row_dimensions[r].height = 24; yaz(s, f"A{r}", k, True, 10)
    for x in "BCDE": yaz(s, f"{x}{r}", s=11, zemin="FFF8E1", h="center")
dvs.add(f"B6:E{5+len(SAYILAN)}"); s.print_area = f"A1:E{5+len(SAYILAN)}"

h = sayfa("Nasıl Doldurulur", [6, 34, 16, 16, 44], "E")
baslik(h, "E", "FORM NASIL DOLDURULUR?", "Personele formla birlikte bir kez verilir.")
r = 3
for n, t in enumerate(["Formun ön yüzünü alın, katınızı gezin. Kutuları gezerken doldurun, sonradan hatırlayarak yazmayın.",
    "Yalnızca kendi katınızın sütununu doldurun.",
    "“Evet / Hayır” sorularında tek kutuyu işaretleyin. Emin değilseniz tekrar bakın.",
    "Sayı sorularında sorunlu olanları sayıp “Sorunlu” kutusuna yazın. Sorun yoksa 0 yazın.",
    "O iş katınızda yoksa kutuya çizgi ( – ) koyun. Hiçbir kutuyu boş bırakmayın.",
    "“Hayır” dediğiniz veya 0’dan büyük sayı yazdığınız her işi arka yüzdeki Sorun Kaydı’na yazın.",
    "Tehlikeli bir durum görürseniz formu beklemeyin, müdüre hemen haber verin. Örnek: kilitli yangın kapısı, sallanan korkuluk, asansör arızası.",
    "Adınızı, tarihi yazın ve imzalayın. Haftalık formu haftanın son iş günü, aylık formu ayın son iş günü teslim edin."], 1):
    h.row_dimensions[r].height = 31; yaz(h, f"A{r}", n, True, 12, KOYU, ORTA, "center"); yaz(h, f"B{r}:E{r}", t, s=10); r += 1
h.row_dimensions[r].height = 12; r += 1
def bas(t, ks):
    global r
    h.row_dimensions[r].height = 21; yaz(h, f"A{r}:E{r}", t, True, 10, KOYU, ORTA); r += 1
    h.row_dimensions[r].height = 20
    for k, x in zip("ABCDE", ks): yaz(h, f"{k}{r}", x, True, 9, "FFFFFF", KOYU, "center")
    r += 1
bas("ÖRNEK: Ön yüz", ["No", "Soru", "Toplam", "Sorunlu", "Ne anlama geliyor?"])
for sat in [(5, "Kaç cam kirli?", 24, 3, "Katta 24 cam var, 3’ü kirli. Sorun Kaydı’na yazılır."),
            (8, "Kaç tablo tozlu, eğri veya hasarlı?", 12, 0, "12 tablonun hepsine bakıldı, sorun yok."),
            (7, "Su gideri açık mı?", "☐ Evet  ☒ Hayır", None, "Su birikiyor. Sorun Kaydı’na yazılır."),
            (7, "Zemin ve korkuluk temiz mi?", "–", None, "Bu katta balkon yok.")]:
    h.row_dimensions[r].height = 25
    yaz(h, f"A{r}", sat[0], h="center"); yaz(h, f"B{r}", sat[1])
    if sat[3] is None: yaz(h, f"C{r}:D{r}", sat[2], h="center")
    else: yaz(h, f"C{r}", sat[2], h="center"); yaz(h, f"D{r}", sat[3], True, 11, h="center")
    yaz(h, f"E{r}", sat[4]); r += 1
h.row_dimensions[r].height = 12; r += 1
bas("ÖRNEK: Arka yüz, Sorun Kaydı", ["No", "İş", "Kat", "Kime bildirildi?", "Sorun nedir, tam olarak nerede?"])
for n, sat in enumerate([("Camlar", "1. Kat", "Temizlik sorumlusu", "Koridorun sonundaki 3 cam lekeli."),
                         ("Balkonlar", "1. Kat", "Teknik servis", "Arka balkonda su gideri tıkalı.")], 1):
    h.row_dimensions[r].height = 25; yaz(h, f"A{r}", n, h="center")
    for k, v in zip("BCDE", sat): yaz(h, f"{k}{r}", v)
    r += 1
h.print_area = f"A1:E{r-1}"
wb.properties.creator = ""; wb.properties.title = "Bina Kontrol Formları"
wb.save(CIKTI)
