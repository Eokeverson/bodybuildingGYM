# Sistema de Gestão de Academia (SGA) — API & Cloud Architecture

## 1. Visão Geral e Diferenciais do Projeto
### Propósito do Projeto
O **Sistema de Gestão de Academia (SGA)** é uma solução *cloud-native* desenvolvida para gerenciar alunos, matrículas, treinos e agendamentos de vagas em horários de pico[cite: 3, 4]. O projeto resolve gargalos operacionais e otimiza a ocupação do espaço através de uma infraestrutura desacoplada, resiliente e segura hospedada na AWS.

### Diferenciais Competitivos e Técnicos
* **Arquitetura Desacoplada:** Backend construído em **Python / Flask** empacotado em contêineres **Docker**, garantindo portabilidade entre desenvolvimento local e produção[cite: 1, 2, 4].
* **Segurança em Camadas (*Defense in Depth*):** Proteção perimetral na borda (**AWS WAF**), no Load Balancer (**ALB**)[cite: 1, 4, 5] e na aplicação (**WTForms** para CSRF e **Bcrypt** para hashing de senhas)[cite: 2, 4].
* **Previsibilidade Financeira:** Infraestrutura projetada sob medida para cobrir os requisitos operacionais com custo fixado em **$80,65 USD/mês**.

---

## 2. Jornadas de Usuário e Usabilidade
### Jornadas Principais
1. **Autenticação:** O usuário envia credenciais via `POST /api/v1/auth/login`. O servidor valida e retorna um token **JWT**.
2. **Reserva de Vaga:** O aluno consulta os horários disponíveis (`GET /api/v1/slots`) e realiza o agendamento (`POST /api/v1/reservas`) enviando o token JWT no cabeçalho `Authorization: Bearer <token>`.
3. **Gestão de Treinos:** O instrutor cria e atualiza a ficha de treino do aluno (`POST /api/v1/treinos`) e acompanha a presença.

### Usabilidade e DX (Developer Experience)
* **API Semântica:** Respostas em JSON com paginaConectividade e Security Groups

    sg-alb (Load Balancer):

        Inbound: Portas 80 (HTTP) e 443 (HTTPS) vindas da Internet (0.0.0.0/0).

        Outbound: Porta 5000 liberada para sg-ec2.

    sg-ec2 (Aplicação Flask):

        Inbound: Porta 5000 permitida exclusivamente de sg-alb[cite: 2, 4].

        Outbound: Porta 3306 liberada para sg-rds.

    sg-rds (MySQL):

        Inbound: Porta 3306 (MySQL) permitida exclusivamente de sg-ec2[cite: 2, 4].

        Outbound: Nenhum (totalmente isolado da internet)[cite: 2, 4].

Banco de Dados (Amazon RDS)

    Instância: db.t2.micro rodando MySQL 8.0 em modelo On-Demand (100% de utilização / 730 horas mensais)[cite: 1, 3, 5].

    Armazenamento: 20 GB SSD de uso geral (gp2)[cite: 1, 3, 5].

    Implantação: Single-AZ (Zona Única de Disponibilidade) para redução de custos no ambiente de validação[cite: 1, 3, 5].

Segurança de Borda (AWS WAF)

    Anexado diretamente ao ALB[cite: 1, 4, 5].

    Configurado com 1 Web ACL e 2 regras personalizadas[cite: 1, 4, 5]:

        Bloqueio de injeção de código (SQL Injection)[cite: 1, 4, 5].

        Mitigação de sobrecarga de rede (DDoS)[cite: 1, 4, 5].ção padronizada e uso rigoroso de códigos HTTP (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`).
* **Tratamento de Erros:** Mensagens explicativas padronizadas (ex: `{ "error": "BAD_REQUEST", "message": "Campo obrigatório ausente" }`).

---

## 3. System Design e Arquitetura Cloud (AWS)

### Recursos AWS Utilizados (100% Alinhados à Estimativa)
* **AWS VPC:** Rede privada virtual dividida em 3 camadas de sub-redes.
* **Amazon EC2:** Servidor de aplicação rodando a instância `t4g.nano` (Linux, Graviton2).
* **Amazon RDS for MySQL:** Banco de dados relacional gerenciado rodando em instância `db.t2.micro` (Single-AZ) com 20 GB de armazenamento SSD `gp2`[cite: 1, 3, 5].
* **Application Load Balancer (ALB):** Balanceador de carga na porta de entrada da rede para distribuição de tráfego de camada 7[cite: 1, 3, 5].
* **AWS WAF (Web Application Firewall):** Firewall de borda anexado ao ALB.

### Topologia de Rede (VPC)
```text
                                INTERNET
                                   │
                                   ▼
                  ┌─────────────────────────────────┐
                  │       AWS WAF (Firewall)        │
                  └─────────────────────────────────┘
                                   │
                                   ▼
    VPC (10.0.0.0/16)              │
   ┌───────────────────────────────┼───────────────────────────────┐
   │ SUB-REDE PÚBLICA (`10.0.1.0/24`)                              │
   │ ┌───────────────────────────────────────────────────────────┐ │
   │ │            Application Load Balancer (ALB)                │ │
   │ └───────────────────────────────────────────────────────────┘ │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA APLICAÇÃO (`10.0.2.0/24`)                    │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon EC2 (t4g.nano - Docker / Flask)                  │   │
   │ └─────────────────────────────┬───────────────────────────┘   │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA DADOS (`10.0.3.0/24`)                        │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon RDS for MySQL (db.t2.micro - Single-AZ)           │   │
   │ └─────────────────────────────────────────────────────────┘   │
   └───────────────────────────────────────────────────────────────┘
```

### Conectividade e Security Groups
* **`sg-alb` (Load Balancer):**
  * **Inbound:** Portas `80` (Conectividade e Security Groups

    sg-alb (Load Balancer):

        Inbound: Portas 80 (HTTP) e 443 (HTTPS) vindas da Internet (0.0.0.0/0).

        Outbound: Porta 5000 liberada para sg-ec2.

    sg-ec2 (Aplicação Flask):

        Inbound: Porta 5000 permitida exclusivamente de sg-alb[cite: 2, 4].

        Outbound: Porta 3306 liberada para sg-rds.

    sg-rds (MySQL):

        Inbound: Porta 3306 (MySQL) permitida exclusivamente de sg-ec2[cite: 2, 4].

        Outbound: Nenhum (totalmente isolado da internet)[cite: 2, 4].

Banco de Dados (Amazon RDS)

    Instância: db.t2.micro rodando MySQL 8.0 em modelo On-Demand (100% de utilização / 730 horas mensais)[cite: 1, 3, 5].

    Armazenamento: 20 GB SSD de uso geral (gp2)[cite: 1, 3, 5].

    Implantação: Single-AZ (Zona Única de Disponibilidade) para redução de custos no ambiente de validação[cite: 1, 3, 5].

Segurança de Borda (AWS WAF)

    Anexado diretamente ao ALB[cite: 1, 4, 5].

    Configurado com 1 Web ACL e 2 regras personalizadas[cite: 1, 4, 5]:

        Bloqueio de injeção de código (SQL Injection)[cite: 1, 4, 5].

        Mitigação de sobrecarga de rede (DDoS)[cite: 1, 4, 5].HTTP) e `443` (HTTPS) vindas da Internet (`0.0.0.0/0`).
  * **Outbound:** Porta `5000` liberada para `sg-ec2`.
* **`sg-ec2` (Aplicação Flask):**
  * **Inbound:** Porta `5000` permitida **exclusivamente** de `sg-alb`[cite: 2, 4].
  * **Outbound:** Porta `3306` liberada para `sg-rds`.
* **`sg-rds` (MySQL):**
  * **Inbound:** Porta `3306` (MySQL) permitida **exclusivamente** de `sg-ec2`[cite: 2, 4].
  * **Outbound:** Nenhum (totalmente isolado da internet)[cite: 2, 4].

### Banco de Dados (Amazon RDS)
* **Instância:** `db.t2.micro` rodando MySQL 8.0 em modelo *On-Demand* (100% de utilização / 730 horas mensais)[cite: 1, 3, 5].
* **Armazenamento:** 20 GB SSD de uso geral (`gp2`)[cite: 1, 3, 5].
* **Implantação:** **Single-AZ** (Zona Única de Disponibilidade) para redução de custos no ambiente de validação[cite: 1, 3, 5].

### Segurança de Borda (AWS WAF)
* Anexado diretamente ao ALB[cite: 1, 4, 5].
* Configurado com 1 Web ACL e **2 regras personalizadas**[cite: 1, 4, 5]:
  1. Bloqueio de injeção de código (*SQL Injection*)[cite: 1, 4, 5].
  2. Mitigação de sobrecarga de rede (*DDoS*)[cite: 1, 4, 5].

---

## 4. Segurança e Gestão de Acessos (IAM)
### Estrutura de Roles e Policies
* **`EC2-App-Role`:** Anexada ao servidor EC2. Permite apenas permissões de leitura do registro de contêineres (`AmazonEC2ContainerRegistryReadOnly`) para puxar imagens Docker do ECR[cite: 4].
* **`GitHub-Actions-Role`:** Utiliza autenticação federada via OIDC (OpenID Connect) para que o CI/CD atualize a aplicação sem armazenar chaves de acesso estáticas no repositório[cite: 4].

### Segurança de Dados
* **Em Trânsito:** Criptografia via TLS/HTTPS gerenciada no ALB[cite: 2, 4].
* **Em Repouso:** Criptografia AES-256 habilitada nos volumes do RDS e discos do EC2 via **AWS KMS**[cite: 4].

---

## 5. Plano de Escalonamento (Auto Scaling)
### Estratégia de Redimensionamento
* **Fase Inicial / Validação (Scale Up):** Ajuste manual de recursos do EC2 (`t4g.nano` para `t3.micro` / `t3.small`) caso haja gargalos de memória[cite: 1, 2, 3, 5].
* **Fase de Produção (Scale Out):**
  * **Configuração:** Limite de 1 a 3 instâncias EC2 rodando em paralelo via Auto Scaling Group[cite: 2, 3].
  * **Métrica de Disparo:** Adicionar 1 nova instância quando o consumo médio de CPU atingir **80%**[cite: 4].
  * **Proteção Financeira:** Teto máximo fixado em 3 instâncias para evitar estouro do orçamento planejado.
  ```
  ## 6. Estrutura de Banco de Dados (SQLAlchemy)

### Dicionário de Dados

#### Tabela: `aluno` (Herda da classe abstrata `Pessoa`)
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador único do aluno |
| `nome` | String | Nullable | Nome completo do aluno |
| `email` | String | Nullable | Endereço de e-mail |
| `senha` | String | Nullable | Hash da senha de acesso |
| `telefone` | String | Nullable | Telefone de contato |
| `is_admin` | Boolean | NOT NULL, Default `False` | Flag de privilégios administrativos |
| `id_plano` | Integer | Foreign Key (`plano.id`), Nullable | Plano associado ao aluno |
| `id_instrutor` | Integer | Foreign Key (`instrutor.id`), Nullable | Instrutor vinculado ao aluno |

#### Tabela: `instrutor` (Herda da classe abstrata `Pessoa`)
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador único do instrutor |
| `nome` | String | Nullable | Nome do instrutor |
| `email` | String | Nullable | Endereço de e-mail |
| `senha` | String | Nullable | Hash da senha de acesso |
| `telefone` | String | Nullable | Telefone de contato |
| `is_admin` | Boolean | NOT NULL, Default `False` | Flag de privilégios administrativos |

#### Tabela: `plano`
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador único do plano |
| `nome` | String | Nullable | Nome/identificação do plano |
| `preco` | Integer | Nullable | Preço da mensalidade do plano |
| `vantagens` | String | Nullable | Lista de vantagens do plano |
| `desvantagens` | String | Nullable | Limitações ou restrições do plano |

#### Tabela: `agenda`
| Coluna | Tipo | Constraints | Descrição |
| :--- | :--- | :--- | :--- |
| `id` | Integer | Primary Key, Auto Increment | Identificador do agendamento |
| `id_aluno` | Integer | Foreign Key (`aluno.id`), Unique, NOT NULL | Aluno vinculado (Relação 1:1) |
| `id_instrutor` | Integer | Foreign Key (`instrutor.id`), NOT NULL | Instrutor responsável |
| `slot` | Integer | NOT NULL | Número do slot do horário (1 a 6) |
| `data_contratacao` | DateTime | Default `datetime.utcnow` | Data/hora em que a reserva foi criada |
| *_table_args_* | UniqueConstraint | `_instrutor_slot_uc` (`id_instrutor`, `slot`) | Impede que um instrutor tenha o mesmo slot duplicado |

``### Mapeamento ORM (SQLAlchemy)

  python
from academia import db
from flask_login import UserMixin
from datetime import datetime

class Pessoa(db.Model, UserMixin):
    __abstract__ = True
    
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String, nullable=True)
    email = db.Column(db.String, nullable=True)
    senha = db.Column(db.String, nullable=True)
    telefone = db.Column(db.String, nullable=True)
    is_admin = db.Column(db.Boolean, default=False, nullable=False)

class Aluno(Pessoa):
    __tablename__ = 'aluno'
    
    id_plano = db.Column(db.Integer, db.ForeignKey('plano.id'), nullable=True)
    id_instrutor = db.Column(db.Integer, db.ForeignKey('instrutor.id'), nullable=True)
    
    agendamento = db.relationship('Agenda', backref='aluno', uselist=False, lazy=True)

class Instrutor(Pessoa):
    __tablename__ = 'instrutor'
    
    agendamentos = db.relationship('Agenda', backref='instrutor', lazy=True)

class Plano(db.Model):
    __tablename__ = 'plano'
    
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String, nullable=True)
    preco = db.Column(db.Integer, nullable=True)
    vantagens = db.Column(db.String, nullable=True)
    desvantagens = db.Column(db.String, nullable=True)

class Agenda(db.Model):
    __tablename__ = 'agenda'
    
    id = db.Column(db.Integer, primary_key=True)
    id_aluno = db.Column(db.Integer, db.ForeignKey('aluno.id'), unique=True, nullable=False)
    id_instrutor = db.Column(db.Integer, db.ForeignKey('instrutor.id'), nullable=False)
    slot = db.Column(db.Integer, nullable=False)
    data_contratacao = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('id_instrutor', 'slot', name='_instrutor_slot_uc'),
    )
```
