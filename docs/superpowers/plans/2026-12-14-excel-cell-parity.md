# Excel PivotTable hücre uyumu — 1.0.0 yolu

Gece döngüsünün iş listesi. Her madde ayrı commit; branch `feature/excel-cell-parity`.
Görsel karşılaştırma: Excel 365, varsayılan stil PivotStyleLight16.

## Excel'in referans davranışı

- **Kompakt (varsayılan)**: tek satır etiketi sütunu, başlığı "Row Labels ▼" / "Satır Etiketleri".
  Alt düzeyler girintili. Grup satırı yalnız öğe adını taşır ("Akdeniz"), ara toplam o satırda (üstte).
- **Anahat (Outline)**: her alan kendi sütununda, grup satırı kendi satırında (toplam üstte), çocuklar
  sonraki satırdan ve sonraki sütundan başlar.
- **Tablo (Tabular)**: her alan kendi sütununda, ilk çocuk ebeveynle aynı satırda; ara toplam grubun
  altında "Akdeniz Toplam" satırı. Öğe etiketi tekrarlanmaz (Repeat item labels kapalı).
- Ara toplam etiketi "X Toplam" / "X Total"; genel toplam "Genel Toplam" / "Grand Total" (ayrı metin).
- Sol üst köşe: değer başlığı ("Toplam Tutar" / "Sum of Amount"), yanında "Sütun Etiketleri ▼".
- Genişlet/daralt: öğe hücresinde 9px kare kutu içinde −/+ (⊟/⊞).
- Sütun öğe başlıkları sola yaslı; değerler sağa.
- Boş hücre: boş (For empty cells show: ""), boş öğe etiketi "(boş)" / "(blank)".
- PivotStyleLight16: başlık satırı #DDEBF7 zemin + kalın + alt çizgi #9BC2E6; grup satırları kalın,
  üstünde ince #9BC2E6 çizgi; genel toplam satırı kalın, #DDEBF7 zemin, üst çizgi #9BC2E6.
- Seçili hücre: yeşil (#217346) 2px çerçeve; aralık gri dolgu.

## Liste (öncelik sırası)

- [x] 1. `grandTotalText` ayrı metin; üstteki grup satırı yalnız öğe adını gösterir.
- [x] 2. Gerçek Tablo formu (`layoutMode: "tabular"`), mevcut davranış `"outline"` adıyla.
- [x] 3. ⊟/⊞ kutu toggle.
- [x] 4. Sol üst köşe: değer başlığı + "Sütun Etiketleri" satırı (kompakt/anahat/tablo).
- [x] 5. PivotStyleLight16 varsayılan renkleri, sütun başlıkları sola yaslı.
- [x] 6. Boş hücre "" / boş etiket "(blank)" varsayılanları.
- [x] 7. Excel seçim görünümü.
- [x] 8. "Her öğeden sonra boş satır" seçeneği.
- [x] 10. Excel görünümündeki tablonun dışa aktarımı aynı renkleri taşır.
- [x] 11. README'de "Excel görünümü" bölümü; demo sayfaları Excel görünümünü gösterir.
- [x] 9. 1.0.0 sürümü: sürüm numaraları, CHANGELOG, README, public-api.

## Sonraki tur (1.0.0 sonrası cila; her biri 1.0.x/1.1 olarak)

- [x] 12. Değerler satırlarda (valuesPosition "rows") + Excel başlığı: "Değerler" köşe hücresi Excel'deki yerinde.
- [x] 13. Çok değerli sütun toplamları Excel adlarıyla: "2024 Toplam Tutar", "Toplam Toplam Tutar".
- [-] 14. Kompakt + birden çok sütun alanı: tek "Sütun Etiketleri" düğmesi — ayrı düğmeler bırakıldı (her alan kendi süzgecini taşır).
- [x] 15. PivotStyleLight16 alt başlık düzeyleri: yalnız 1. düzey ara toplamda mavi çizgi.
- [x] 16. Rapor filtreleri tablonun üstünde: "Alan | (Tümü) ▼".
- [x] 17. Grup etiketine çift tıklama grubu açar/kapatır.

## Zorlama testi (varsayılanlar tabular + excel başlığı + excel görünümü + boş satırlar)

403 e2e testinden 23'ü kırıldı; hepsi eski yapıya dair beklentiler, çalışma zamanı hatası yok.
Bilinen sınır: sanal sütunlar + Excel başlığı + çok değer — uzun toplam başlıkları sütunları
eşitsiz genişletir, pencere ortalama genişlikle tahmin ettiğinden tek kaydırma olayı sona
ulaşmayabilir; sonraki kaydırma olayları düzeltir.
- [x] 18. Excel görünümünde kompakt girinti: çocuk etiketi ebeveyn etiketinin altında başlar.
