# App de estudos — concursos (Gabriel)

App web pessoal, estático (HTML/CSS/JS puros, sem build): grade semanal com blocos A/B/C,
rodízio de Legislação Especial, checklist de aulas por disciplina/módulo, revisões 1/7/30 dias,
questões por assunto (sessões de 5/10/20), caderno de erros e progresso.

Arquivos: `index.html`, `style.css`, `app.js`, `dados.json` (269 aulas + grade/rodízio),
`questoes.json` (150 questões por assunto).

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (ex.: `estudos-concursos`).
2. Suba **os arquivos desta pasta `app/`** para a raiz do repositório
   (pelo site: *Add file → Upload files*; ou por `git add . && git commit && git push`).
3. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branch `main`, pasta `/ (root)`, e salve.
4. Em 1–2 minutos o link aparece na mesma tela (algo como
   `https://SEU-USUARIO.github.io/estudos-concursos/`). Abra no celular e adicione à tela inicial.

## Progresso

O progresso (aulas, questões, erros, revisões) fica salvo no **localStorage do aparelho/navegador**
— não sincroniza sozinho entre celular e computador. Use **Progresso → Exportar/Importar (JSON)**
para trocar de aparelho ou fazer backup.

Os links das aulas abrem os cursos originais na RB Carreiras Policiais (onde você já está logado);
nenhum PDF/vídeo pago é hospedado aqui. O atalho de questões abre o Gran Questões (conta gratuita).
