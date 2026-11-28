# IronFit — Arquitetura Cloud (Angular + Flask API + Docker + AWS)

## O que foi adaptado
1. **Back-end (`academia/`)**: Convertido de renderização HTML (`render_template`) para **API REST JSON** (`/api/...`), mantendo exatamente os mesmos modelos (`Aluno`, `Instrutor`, `Plano`, `Agenda`), hash `bcrypt`, logs (`log.txt`) e suporte tanto para SQLite local quanto para **Amazon RDS MySQL** via `DATABASE_URI` no `.env`.
2. **Front-end (`frontend/`)**: Criado em **Angular 18** substituindo todos os arquivos de `templates/`, preservando 100% do visual original (`base.css`, `index.css`, `login.css`, `cadastro.css`, `dashboard.css`, `dashboardinstrutor.css`, `agenda.css`, `painel.css`, `alunos.css`, `instrutores.css`, `planos.css`, `escolherPlano.css`, `trocarPlano.css`, `editarUsuario.css`, `editarPlano.css` e imagens).
3. **Empacotamento Docker (`docker-compose.yml`, `Dockerfile.backend`, `frontend/Dockerfile`)**:
   - Container `ironfit-backend`: Python 3.12 + Gunicorn + Flask API (porta interna `5000`).
   - Container `ironfit-frontend`: Build Angular servido pelo Nginx (porta `80`), fazendo proxy reverso de `/api/*` para o Flask.

## Como rodar com Docker (Local ou na EC2)
```bash
docker compose up --build -d
```
Acesse no navegador: `http://localhost` (ou o DNS do Application Load Balancer na AWS).
- Login Admin padrão: `admin@ironfit.com` / `admin123`

## Conectar ao Amazon RDS MySQL na AWS
Edite o arquivo `.env` na raiz do projeto antes de subir o container na EC2:
```env
DATABASE_URI=mysql+pymysql://admin:SUA_SENHA@seu-endpoint.rds.amazonaws.com:3306/ironfit
SECRET_KEY=girnubgrb8gbr8gjhi0erwjg980ehr89gjrde9jg8r9eugr4567987
```
