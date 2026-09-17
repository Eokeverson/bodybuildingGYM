# 📌 Sistema de Gestão de Academia (SGA) — API & Cloud Architecture

## 1. Visão Geral e Diferenciais do Projeto
### Propósito do Projeto
O **Sistema de Gestão de Academia (SGA)** é uma solução *cloud-native* desenvolvida para gerenciar alunos, matrículas, treinos e agendamentos de vagas em horários de pico[cite: 3, 4]. O projeto resolve gargalos operacionais e otimiza a ocupação do espaço através de uma infraestrutura desacoplada, resiliente e segura hospedada na AWS[cite: 1, 4, 5].

### Diferenciais Competitivos e Técnicos
* **Arquitetura Desacoplada:** Backend construído em **Python / Flask** empacotado em contêineres **Docker**, garantindo portabilidade entre desenvolvimento local e produção[cite: 1, 2, 4].
* **Segurança em Camadas (*Defense in Depth*):** Proteção perimetral na borda (**AWS WAF**)[cite: 1, 4, 5], no Load Balancer (**ALB**)[cite: 1, 4, 5] e na aplicação (**WTForms** para CSRF e **Bcrypt** para hashing de senhas)[cite: 2, 4].
* **Previsibilidade Financeira:** Infraestrutura projetada sob medida para cobrir os requisitos operacionais com custo fixado em **$80,65 USD/mês**[cite: 1, 4, 5].

---

## 2. Jornadas de Usuário e Usabilidade
### Jornadas Principais
1. **Autenticação:** O usuário envia credenciais via `POST /api/v1/auth/login`. O servidor valida e retorna um token **JWT**.
2. **Reserva de Vaga:** O aluno consulta os horários disponíveis (`GET /api/v1/slots`) e realiza o agendamento (`POST /api/v1/reservas`) enviando o token JWT no cabeçalho `Authorization: Bearer <token>`.
3. **Gestão de Treinos:** O instrutor cria e atualiza a ficha de treino do aluno (`POST /api/v1/treinos`) e acompanha a presença.

### Usabilidade e DX (Developer Experience)
* **API Semântica:** Respostas em JSON com paginação padronizada e uso rigoroso de códigos HTTP (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`).
* **Tratamento de Erros:** Mensagens explicativas padronizadas (ex: `{ "error": "BAD_REQUEST", "message": "Campo obrigatório ausente" }`).

---

## 3. System Design e Arquitetura Cloud (AWS)

### Recursos AWS Utilizados (100% Alinhados à Estimativa)
* **AWS VPC:** Rede privada virtual dividida em 3 camadas de sub-redes[cite: 2, 4].
* **Amazon EC2:** Servidor de aplicação rodando a instância `t4g.nano` (Linux, Graviton2)[cite: 1, 3, 5].
* **Amazon RDS for MySQL:** Banco de dados relacional gerenciado rodando em instância `db.t2.micro` (Single-AZ) com 20 GB de armazenamento SSD `gp2`[cite: 1, 3, 5].
* **Application Load Balancer (ALB):** Balanceador de carga na porta de entrada da rede para distribuição de tráfego de camada 7[cite: 1, 3, 5].
* **AWS WAF (Web Application Firewall):** Firewall de borda anexado ao ALB[cite: 1, 3, 5].

### Topologia de Rede (VPC)
```text
                                INTERNET
                                   │
                                   ▼
                  ┌─────────────────────────────────┐
                  │       AWS WAF (Firewall)        │[cite: 1, 4, 5]
                  └─────────────────────────────────┘
                                   │
                                   ▼
    VPC (10.0.0.0/16)              │
   ┌───────────────────────────────┼───────────────────────────────┐
   │ SUB-REDE PÚBLICA (`10.0.1.0/24`)                              │
   │ ┌───────────────────────────────────────────────────────────┐ │
   │ │            Application Load Balancer (ALB)                │ │[cite: 1, 4, 5]
   │ └───────────────────────────────────────────────────────────┘ │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA APLICAÇÃO (`10.0.2.0/24`)                    │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon EC2 (t4g.nano - Docker / Flask)                  │   │[cite: 1, 4, 5]
   │ └─────────────────────────────┬───────────────────────────┘   │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA DADOS (`10.0.3.0/24`)                        │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon RDS for MySQL (db.t2.micro - Single-AZ)           │   │[cite: 1, 4, 5]
   │ └─────────────────────────────────────────────────────────┘   │
   └───────────────────────────────────────────────────────────────┘
```
---

## 4. Segurança e Gestão de Acessos (IAM)
### Estrutura de Roles e Policies
* **`EC2-App-Role`:** Anexada ao servidor EC2. Permite apenas permissões de leitura do registro de contêineres (`AmazonEC2ContainerRegistryReadOnly`) para puxar imagens Docker do ECR.
* **`GitHub-Actions-Role`:** Utiliza autenticação federada via OIDC (OpenID Connect) para que o CI/CD atualize a aplicação sem armazenar chaves de acesso estáticas no repositório.

### Segurança de Dados
* **Em Trânsito:** Criptografia via TLS/HTTPS gerenciada no ALB[cite: 2, 4].
* **Em Repouso:** Criptografia AES-256 habilitada nos volumes do RDS e discos do EC2 via **AWS KMS**.

---

## 5. Plano de Escalonamento (Auto Scaling)
### Estratégia de Redimensionamento
* **Fase Inicial / Validação (Scale Up):** Ajuste manual de recursos do EC2 (`t4g.nano` para `t3.micro` / `t3.small`) caso haja gargalos de memória[cite: 1, 2, 3, 5].
* **Fase de Produção (Scale Out):**
  * **Configuração:** Limite de 1 a 3 instâncias EC2 rodando em paralelo via Auto Scaling Group[cite: 2, 3].
  * **Métrica de Disparo:** Adicionar 1 nova instância quando o consumo médio de CPU atingir **80%**.
  * **Proteção Financeira:** Teto máximo fixado em 3 instâncias para evitar estouro do orçamento planejado[cite: 2, 3].

---

## 6. Estrutura de Banco de Dados (SQLAlchemy)

### Dicionário de Dados
#### Tabela: `usuarios`
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, AutoIncrement | Identificador único |
| `nome` | VARCHAR(100) | NOT NULL | Nome completo |
| `email` | VARCHAR(120) | Unique, NOT NULL, Index | E-mail para login |
| `senha_hash` | VARCHAR(255) | NOT NULL | Hash da senha com Bcrypt |
| `tipo` | Enum('ALUNO', 'INSTRUTOR', 'ADMIN') | NOT NULL | Perfil de acesso |

#### Tabela: `reservas`
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, AutoIncrement | Identificador da reserva |
| `usuario_id` | Integer | FK(`usuarios.id`), NOT NULL | Aluno associado |
| `data_horario` | DATETIME | NOT NULL | Data/hora da vaga |
| `status` | Enum('CONFIRMADA', 'CANCELADA') | NOT NULL, Default 'CONFIRMADA' | Situação do agendamento |

### Mapeamento ORM (SQLAlchemy)
```python
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class Usuario(db.Model):
    __tablename__ = 'usuarios'
    
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    senha_hash = db.Column(db.String(255), nullable=False)
    tipo = db.Column(db.Enum('ALUNO', 'INSTRUTOR', 'ADMIN'), nullable=False)
    
    reservas = db.relationship('Reserva', backref='usuario', lazy=True)

class Reserva(db.Model):
    __tablename__ = 'reservas'
    
    id = db.Column(db.Integer, primary_key=True)
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)
    data_horario = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    status = db.Column(db.Enum('CONFIRMADA', 'CANCELADA'), default='CONFIRMADA', nullable=False)
```
---

## 7. Design de Software (UML Descritivo)

### Diagrama de Classes
* **`Usuario`**:
  * *Atributos:* `id: int`, `nome: str`, `email: str`, `senha_hash: str`, `tipo: Enum`.
  * *Métodos:* `autenticar(senha) -> bool`, `gerar_jwt() -> str`.
* **`Reserva`**:
  * *Atributos:* `id: int`, `usuario_id: int`, `data_horario: datetime`, `status: Enum`.
  * *Métodos:* `cancelar() -> void`.

### Diagrama de Sequência: Autenticação
1. `Cliente` ──> `POST /api/v1/auth/login` ──> `AuthController`
2. `AuthController` consulta o usuário no `RDS MySQL` via SQLAlchemy.
3. `RDS MySQL` retorna o hash registrado.
4. `AuthController` valida a senha com `Bcrypt`.
5. `AuthController` gera o token **JWT** e responde `200 OK` para o `Cliente`[cite: 4].

---

## 8. Design e Documentação da API REST
* **Versionamento:** Prefixo `/api/v1/` em todas as rotas[cite: 4].
* **Rotas Principais:**
  * `POST /api/v1/auth/login` — Autenticação de usuários.
  * `GET /api/v1/slots` — Consulta de vagas disponíveis (Protegida por JWT).
  * `POST /api/v1/reservas` — Criação de agendamentos (Protegida por JWT).
  * `DELETE /api/v1/reservas/<id>` — Cancelamento de reservas (Protegida por JWT).
* **Documentação:** Swagger UI integrado ao Flask via `flasgger` e disponível no endpoint `/api/v1/docs`[cite: 4].

---

## 9. Estratégia de Testes (QA)
* **Testes Unitários:** Desenvolvidos com `pytest` e `unittest.mock` para validar regras de negócio, criptografia de senhas e geração de tokens sem conectar ao banco de dados[cite: 4].
* **Testes de Integração:** Executados contra um banco MySQL rodando em contêiner Docker para testar rotas e validações do SQLAlchemy[cite: 4].
* **Testes E2E:** Suíte automatizada simulando requisições completas da API HTTP[cite: 4].

---

## 10. DevOps, CI/CD e Infraestrutura como Código
* **Terraform:** Toda a infraestrutura na AWS (VPC, Subnets, ALB, WAF, EC2, RDS) é declarada em scripts `.tf`[cite: 4].
* **Docker:** Multi-stage `Dockerfile` para gerar imagens otimizadas e leves da aplicação Flask[cite: 4].
* **AWS ECR & GitHub Secrets:** Pipeline no GitHub Actions constrói a imagem, envia para o ECR usando credenciais mantidas em segredo e realiza o deploy no servidor EC2[cite: 4].

