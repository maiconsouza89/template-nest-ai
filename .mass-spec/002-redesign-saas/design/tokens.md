# Tokens do Figma (Fundamentos), lidos em 2026-12-14

Fonte: arquivo Figma `andaime-ai` (fileKey `8SjHWJkycDnfMhSkUfLpI2`), coleção de variáveis **Semantic** (modos Light e Dark), cada uma com o nome CSS do web na sintaxe de código (`var(--<nome>)`). Os valores abaixo são os finais, já resolvidos dos aliases da coleção **Primitives**, em sRGB hex (com alfa nos dois últimos dígitos quando há). O `globals.css` os escreve em OKLCH, convertidos destes valores.

## Cores

| Token | Light | Dark | Primitivo (Light / Dark) |
|---|---|---|---|
| `--background` | `#fdf9f6` | `#110f0d` | neutral/50 / neutral/950 |
| `--foreground` | `#110f0d` | `#fdf9f6` | neutral/950 / neutral/50 |
| `--card` | `#fdf9f6` | `#1b1916` | neutral/50 / neutral/900 |
| `--card-foreground` | `#110f0d` | `#fdf9f6` | neutral/950 / neutral/50 |
| `--popover` | `#fdf9f6` | `#262421` | neutral/50 / neutral/800 |
| `--popover-foreground` | `#110f0d` | `#fdf9f6` | neutral/950 / neutral/50 |
| `--primary` | `#3f4eca` | `#859dff` | accent/600 / accent/400 |
| `--primary-foreground` | `#fdf9f6` | `#110f0d` | neutral/50 / neutral/950 |
| `--secondary` | `#f5f2ee` | `#373532` | neutral/100 / neutral/700 |
| `--secondary-foreground` | `#1b1916` | `#fdf9f6` | neutral/900 / neutral/50 |
| `--muted` | `#f5f2ee` | `#373532` | neutral/100 / neutral/700 |
| `--muted-foreground` | `#63605d` | `#a7a4a1` | neutral/600 / neutral/400 |
| `--accent` | `#f5f2ee` | `#373532` | neutral/100 / neutral/700 |
| `--accent-foreground` | `#1b1916` | `#fdf9f6` | neutral/900 / neutral/50 |
| `--destructive` | `#b31220` | `#ff726b` | red/600 / red/400 |
| `--destructive-foreground` | `#fdf9f6` | `#110f0d` | neutral/50 / neutral/950 |
| `--success` | `#007433` | `#53be70` | green/600 / green/400 |
| `--success-foreground` | `#fdf9f6` | `#110f0d` | neutral/50 / neutral/950 |
| `--warning` | `#865400` | `#df911a` | amber/600 / amber/400 |
| `--warning-foreground` | `#fdf9f6` | `#110f0d` | neutral/50 / neutral/950 |
| `--border` | `#110f0d1f` | `#fdf9f61f` | neutral/950-a12 / neutral/50-a12 |
| `--input` | `#110f0d7a` | `#fdf9f666` | neutral/950-a48 / neutral/50-a40 |
| `--ring` | `#5b71f0` | `#859dff` | accent/500 / accent/400 |
| `--chart-1` | `#c5d3ff` | `#dee5fe` | accent/300 / accent/200 |
| `--chart-2` | `#859dff` | `#c5d3ff` | accent/400 / accent/300 |
| `--chart-3` | `#5b71f0` | `#859dff` | accent/500 / accent/400 |
| `--chart-4` | `#3f4eca` | `#5b71f0` | accent/600 / accent/500 |
| `--chart-5` | `#1e1594` | `#3f4eca` | accent/700 / accent/600 |
| `--sidebar` | `#f5f2ee` | `#1b1916` | neutral/100 / neutral/900 |
| `--sidebar-foreground` | `#110f0d` | `#fdf9f6` | neutral/950 / neutral/50 |
| `--sidebar-primary` | `#3f4eca` | `#859dff` | accent/600 / accent/400 |
| `--sidebar-primary-foreground` | `#fdf9f6` | `#110f0d` | neutral/50 / neutral/950 |
| `--sidebar-accent` | `#e9e6e2` | `#262421` | neutral/200 / neutral/800 |
| `--sidebar-accent-foreground` | `#1b1916` | `#fdf9f6` | neutral/900 / neutral/50 |
| `--sidebar-border` | `#110f0d1f` | `#fdf9f61f` | neutral/950-a12 / neutral/50-a12 |
| `--sidebar-ring` | `#5b71f0` | `#859dff` | accent/500 / accent/400 |

## Raio

`--radius-sm` 6px, `--radius-md` 8px, `--radius-lg` 10px, `--radius-xl` 14px, `--radius-2xl` 18px, `--radius-3xl` 22px, `--radius-4xl` 26px. São os que o `globals.css` já deriva de `--radius: 0.625rem` (10px).

## Texto

Fonte Geist (Regular 400, Medium 500, SemiBold 600) e Geist Mono (Regular 400).

| Estilo | Fonte | Tamanho / altura da linha | Classe Tailwind equivalente |
|---|---|---|---|
| heading/lg | Geist SemiBold | 24 / 32 | `text-2xl font-semibold` |
| heading/md | Geist SemiBold | 20 / 28 | `text-xl font-semibold` |
| heading/sm | Geist SemiBold | 18 / 28 | `text-lg font-semibold` |
| body/lg | Geist Regular | 16 / 24 | `text-base` |
| body/md | Geist Regular | 14 / 20 | `text-sm` |
| body/sm | Geist Regular | 13 / 20 | `text-[13px] leading-5` |
| caption | Geist Regular | 12 / 16 | `text-xs` |
| label | Geist Medium | 14 / 20 | `text-sm font-medium` |
| mono/md | Geist Mono Regular | 13 / 20 | `font-mono text-[13px] leading-5` |
| mono/sm | Geist Mono Regular | 12 / 16 | `font-mono text-xs` |
