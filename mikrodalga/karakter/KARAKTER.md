# TEYFİK (ana karakter) — her videoda aynı
Kaynak: karakter/teyfik.png. Kod: karakter/teyfik.js (+ rig.js ortak yardımcılar). Referanstan ölçülen renkler:

| parça | hex |
|---|---|
| deri | #e0b994 (gölge #c39274) |
| kazak (hardal) | #d9a52c |
| pantolon | #4d4d52 |
| ayakkabı | #151515 |
| kaş, bıyık | #18130f |
| ağız içi | #3a0a0a |

Oranlar (metre): boy ≈ 1,23. Kalça yüksekliği 0,45. Gövde armut biçimi (lathe, 9 dilim), karın belirgin. Kafa: icosphere (detay 1) kel küre, ölçek 1,12 (referanstaki iri kafa). Kollar ince (yarıçap 0,05), eller küçük blok. Bacaklar ince, ayakkabı blok 0,115×0,07×0,19. Solaktır: karakterin SOL kolu = `armL` (+X yanı).
Yüz: kalın kaş (eğik kutu), nokta göz (beyaz zemin yalnız şaşkın/dehşette görünür), küçük burun, kalın siyah bıyık (3 kapsül), ağız bıyığın altında.
Stil: düz yüzeyli (flat-shaded) low-poly, 2 kademeli toon rampası, ters kabuk dış çizgi (0,011 m).

Pivotlar: hips → torso → (belly, head, armL/armR → elbow); legL/legR → knee → foot. İskelet yok.
Pozlar (setPose): durma, yürüme (`walk` faz + `walkAmt`), oturma (`sit`), merdiven (legL/legR ile), konuşma (`talk`), dinleme, işaret (armL ileri), omuz silkme, el kaldırma, eğilme (`lean`), sıçrama (`hop`, `squash`), sendeleme/düşme (lean+arms).
İfadeler (EXPR): neutral, surprised, suspicious, happy, troubled, curious, understood, horror — `exprAt(keys,t)` yumuşak geçiş yapar.
Hareket: anticipation→overshoot→settle (`antic`, `outBack`), nefes ±%2, göz kırpma 2-4 sn, kafa takibi, konuşmada ağız kelime zamanlarına bağlı (`talkAt`).

Yan karakter MÜHENDİS: karakter/engineer.js — kutu gövde, koyu yeşil yelek (#2f5b3c), turuncu kask (#f08a24), sarı mastar.
