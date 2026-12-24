# 3D Sepak Takraw (Arcade 3v3)

Prototaip permainan **3D Sepak Takraw 3v3** ringan gaya *arcade* deterministik dengan watak *matchstick* (orang lidi 3D).

## Fail Utama
- `sepak-takraw-3d.html` — Versi utama menggunakan **Three.js** dari CDN (buka terus di pelayar moden seperti Chrome/Edge/Safari).
- `preview-canvas.html` — Versi unjuran perspektif **Canvas 3D** bebas CDN luaran (sesuai untuk persekitaran pratonton berkekangan CSP).

## Kawalan (Court-Aligned)
| Kekunci | Tindakan |
| --- | --- |
| `W` / `↑` | Ke depan menuju jaring (`-Z`) |
| `S` / `↓` | Ke belakang menuju garisan belakang (`+Z`) |
| `A` / `←` | Ke kiri gelanggang (`-X`) |
| `D` / `→` | Ke kanan gelanggang (`+X`) |
| `SPACE` | Servis / Sepak / Spike / Block (tahan arah untuk *drop shot* / *deep spike* / sudut) |
| `TAB` / `C` | Tukar posisi aktif (`Striker` → `Feeder` → `Tekong`) |
| `V` | Tukar kamera (`Broadcast` / `Behind`) |

## Struktur Kod Penting
- `CONFIG` & `BOT_CONFIG` — dimensi gelanggang, fizik, dan 3 tahap kesukaran bot (`easy` / `medium` / `hard`).
- `CONFIG.HITBOX` — semua ukuran *collision* (sepakan, servis, *block*) dipusatkan di sini untuk mudah dilaras.
- `isBallTouchingBody()` — fungsi semakan sentuhan bola dengan badan/kaki pemain.
- `checkNetBlockCollisions()` — perlanggaran *block* sebenar di jaring.
- `predictBallLanding()` & `updateActiveChasers()` — ramalan titik jatuh bola dan pengagihan pengejar bot (`isActiveChaser`).
- Anti-cheese asas (*Anti-Drop*) — pada tahap `Medium` & `Hard`, Bot Merah merapat ke jaring apabila mengesan *drop shot* berturut-turut.
