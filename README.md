# Sistema de Gestão de Academia (SGA) — API & Cloud Architecture

## 1. Visão Geral e Diferenciais do Projeto
### Propósito do Projeto
O **Sistema de Gestão de Academia (SGA)** é uma solução *cloud-native* desenvolvida para gerenciar alunos, matrículas, treinos e agendamentos de vagas em horários de pico. O projeto resolve gargalos operacionais e otimiza a ocupação do espaço através de uma infraestrutura desacoplada, resiliente e segura hospedada na AWS.

### Diferenciais Competitivos e Técnicos
* **Arquitetura Desacoplada:** Backend construído em **Python / Flask** empacotado em contêineres **Docker**, garantindo portabilidade entre desenvolvimento local e produção.
* **Segurança em Camadas (*Defense in Depth*):** Proteção perimetral na borda (**AWS WAF**), no Load Balancer (**ALB**) e na aplicação (**WTForms** para CSRF e **Bcrypt** para hashing de senhas)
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

        Inbound: Porta 5000 permitida exclusivamente de sg-alb

        Outbound: Porta 3306 liberada para sg-rds.

    sg-rds (MySQL):

        Inbound: Porta 3306 (MySQL) permitida exclusivamente de sg-ec2

        Outbound: Nenhum (totalmente isolado da internet)

Banco de Dados (Amazon RDS)

    Instância: db.t2.micro rodando MySQL 8.0 em modelo On-Demand (100% de utilização / 730 horas mensais)

    Armazenamento: 20 GB SSD de uso geral (gp2)

    Implantação: Single-AZ (Zona Única de Disponibilidade) para redução de custos no ambiente de validação.

Segurança de Borda (AWS WAF)

    Anexado diretamente ao ALB.

    Configurado com 1 Web ACL e 2 regras personalizadas:

        Bloqueio de injeção de código (SQL Injection)

        Mitigação de sobrecarga de rede (DDoS) padronizada e uso rigoroso de códigos HTTP (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`).
* **Tratamento de Erros:** Mensagens explicativas padronizadas (ex: `{ "error": "BAD_REQUEST", "message": "Campo obrigatório ausente" }`).

---

## 3. System Design e Arquitetura Cloud (AWS)

### Recursos AWS Utilizados (100% Alinhados à Estimativa)
* **AWS VPC:** Rede privada virtual dividida em 3 camadas de sub-redes.
* **Amazon EC2:** Servidor de aplicação rodando a instância `t2.micro` (Linux, Graviton2).
* **Amazon RDS for MySQL:** Banco de dados relacional gerenciado rodando em instância `db.t2.micro` (Single-AZ) com 20 GB de armazenamento SSD `gp2`.
* **Application Load Balancer (ALB):** Balanceador de carga na porta de entrada da rede para distribuição de tráfego de camada 7.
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
   │ │ Amazon EC2 (t2.nano - Docker / Flask)                  │   │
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

        Inbound: Porta 5000 permitida exclusivamente de sg-alb.

        Outbound: Porta 3306 liberada para sg-rds.

    sg-rds (MySQL):

        Inbound: Porta 3306 (MySQL) permitida exclusivamente de sg-ec2.

        Outbound: Nenhum (totalmente isolado da internet).

Banco de Dados (Amazon RDS)

    Instância: db.t2.micro rodando MySQL 8.0 em modelo On-Demand (100% de utilização / 730 horas mensais).

    Armazenamento: 20 GB SSD de uso geral (gp2).

    Implantação: Single-AZ (Zona Única de Disponibilidade) para redução de custos no ambiente de validação.

Segurança de Borda (AWS WAF)

    Anexado diretamente ao ALB.

    Configurado com 1 Web ACL e 2 regras personalizadas.

        Bloqueio de injeção de código (SQL Injection).

        Mitigação de sobrecarga de rede (DDoS) (HTTP) e `443` (HTTPS) vindas da Internet (`0.0.0.0/0`).
  * **Outbound:** Porta `5000` liberada para `sg-ec2`.
* **`sg-ec2` (Aplicação Flask):**
  * **Inbound:** Porta `5000` permitida **exclusivamente** de `sg-alb`.
  * **Outbound:** Porta `3306` liberada para `sg-rds`.
* **`sg-rds` (MySQL):**
  * **Inbound:** Porta `3306` (MySQL) permitida **exclusivamente** de `sg-ec2`.
  * **Outbound:** Nenhum (totalmente isolado da internet).

### Banco de Dados (Amazon RDS)
* **Instância:** `db.t2.micro` rodando MySQL 8.0 em modelo *On-Demand* (100% de utilização / 730 horas mensais).
* **Armazenamento:** 20 GB SSD de uso geral (`gp2`).
* **Implantação:** **Single-AZ** (Zona Única de Disponibilidade) para redução de custos no ambiente de validação.

### Segurança de Borda (AWS WAF)
* Anexado diretamente ao ALB
* Configurado com 1 Web ACL e **2 regras personalizadas**:
  1. Bloqueio de injeção de código (*SQL Injection*):
  2. Mitigação de sobrecarga de rede (*DDoS*).

---

## 4. Segurança e Gestão de Acessos (IAM)
### Estrutura de Roles e Policies
* **`EC2-App-Role`:** Anexada ao servidor EC2. Permite apenas permissões de leitura do registro de contêineres (`AmazonEC2ContainerRegistryReadOnly`) para puxar imagens Docker do ECR
* **`GitHub-Actions-Role`:** Utiliza autenticação federada via OIDC (OpenID Connect) para que o CI/CD atualize a aplicação sem armazenar chaves de acesso estáticas no repositório

### Segurança de Dados
* **Em Trânsito:** Criptografia via TLS/HTTPS gerenciada no ALB.
* **Em Repouso:** Criptografia AES-256 habilitada nos volumes do RDS e discos do EC2 via **AWS KMS**

---

## 5. Plano de Escalonamento (Auto Scaling)
### Estratégia de Redimensionamento
* **Fase Inicial / Validação (Scale Up):** Ajuste manual de recursos do EC2 (`t2.nano` para `t3.micro` / `t3.small`) caso haja gargalos de memória
* **Fase de Produção (Scale Out):**
  * **Configuração:** Limite de 1 a 3 instâncias EC2 rodando em paralelo via Auto Scaling Group.
  * **Métrica de Disparo:** Adicionar 1 nova instância quando o consumo médio de CPU atingir **80%**.
  * **Proteção Financeira:** Teto máximo fixado em 3 instâncias para evitar estouro do orçamento planejado.
  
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

### Mapeamento ORM (SQLAlchemy)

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

## 7. Design de Software (UML Descritivo)

### Visão Geral da Arquitetura do Servidor (Amazon EC2)
* **Ambiente de Hospedagem:** A aplicação executa dentro de uma instância **Amazon EC2 (`t3.micro` / `t2.micro`)**
* **Isolamento via Docker:** A API em **Python / Flask** é empacotada em um contêiner **Docker**
* **Camada Interna de Aplicação:**
  * **WTForms:** Gerencia a segurança interna e a validação de formulários de entrada (proteção nativa e gratuita contra ataques CSRF)[cite: 2].
  * **SQLAlchemy:** Atua como ORM para mapear objetos Python e executar *ORM Queries* de forma parametrizada[cite: 2].
* **Conectividade:** A API dentro do contêiner realiza chamadas para o **Amazon RDS (MySQL)** configurado em Zona Única (*Single-AZ* com 20 GB SSD `gp2`)

---


### Diagramas de Sequência e Fluxo de Requisições

#### Fluxo 1: Inspeção de Tráfego e Bloqueio na Borda (AWS WAF)
1. `User` envia uma requisição HTTP/HTTPS pela `Internet` em direção ao sistema.
2. A requisição atinge a borda no **Amazon WAF**
3. **Avaliação das Regras do WAF:**
   * **Se for tráfego malicioso (SQLi / DDoS):** O WAF bloqueia o acesso imediatamente (`WAF Block SQLi / DDoS`).
   * **Se for tráfego limpo (`Clean Traffic`):** A requisição é liberada para prosseguir na rede[cite: 2].

#### Fluxo 2: Processamento e Roteamento de Requisição Válida
1. O tráfego limpo liberado pelo WAF é entregue ao **Application Load Balancer (ALB)**.
2. O **ALB** roteia a conexão para a instância **Amazon EC2**[cite: 2].
3. Dentro do **EC2**, o contêiner **Docker** recebe o tráfego e repassa para a **Python / Flask API**.
4. O **WTForms** valida os campos da requisição e garante a proteção CSRF[cite: 2].
5. O **SQLAlchemy ORM** monta e executa as consultas SQL[cite: 2].
6. A chamada é finalizada com a leitura/escrita no banco de dados **Amazon RDS for MySQL** em sub-rede privada.

---
## 8. Detalhamento de Custos (AWS Pricing Calculator)

A tabela abaixo reproduz **exatamente** a estimativa detalhada exportada da **Calculadora de Preços da AWS** para a região `US East (N. Virginia)`:

| Serviço AWS | Grupo / Região | Descrição da Configuração no Calculator | Custo Inicial | Custo Mensal (USD) |
| :--- | :--- | :--- | :--- | :--- |
| **Amazon RDS for MySQL** | US East (N. Virginia) | `db.t2.micro`, 20 GB SSD (`gp2`), 1 Nó, Single-AZ, Modelo OnDemand (100% Utilized / 730h) | $0,00 USD | **$54,86 USD** |
| **Elastic Load Balancing (ALB)** | US East (N. Virginia) | 1 Application Load Balancer | $0,00 USD| **$16,66 USD** |
| **AWS Web Application Firewall (WAF)** | US East (N. Virginia) | 1 Web ACL, 2 regras personalizadas por ACL (sem grupos gerenciados extras) | $0,00 USD| **$7,60 USD** |
| **Amazon EC2** | US East (N. Virginia) | Linux, Instância `t2.nano` (Consistent, 1 instância), Compute Savings Plans 3yr No Upfront, DT Entrada/Saída: 0 TB | $0,00 USD| **$1,53 USD** |
| **TOTAL GERAL** | **US East (N. Virginia)** | **Resumo da Estimativa (Modelo Sob Demanda / Pay-as-you-go)** | **$0,00 USD** | **$80,65 USD / mês** |

### Resumo Financeiro da Infraestrutura
* **Custo Inicial Total (Upfront):** $0,00 USD
* **Custo Mensal Estimado:** $80,65 USD
* **Custo Anual Estimado (12 Meses):** $967,80 USD
``
## 9. DevOps, CI/CD e Infraestrutura como Código

### 1. Infraestrutura como Código (Terraform)
* **Provisionamento Declarativo:** Todo o ambiente AWS (VPC, Subnets Públicas e Privadas, Security Groups, EC2, RDS, ALB e WAF) é descrito declarativamente em arquivos de configuração do **Terraform** (`.tf`)[cite: 2, 4].
* **Gestão de Estado (*State Management*):** O arquivo de estado (`terraform.tfstate`) é armazenado de forma segura e remota em um *bucket* **Amazon S3** com *State Locking* habilitado via **Amazon DynamoDB**, garantindo concorrência e rastreabilidade nas alterações de infraestrutura.

---

### 2. Contêinerização (Docker & Multi-Stage Build)
* **Padronização do Ambiente:** A aplicação **Python / Flask** é empacotada em contêineres Docker, eliminando divergências entre o ambiente de desenvolvimento local e o servidor de produção[cite: 2, 4].
* **Build Multi-Stage (`Dockerfile`):**
  * **Estágio 1 (*Builder*):** Instala as dependências, compila pacotes e prepara o ambiente Python.
  * **Estágio 2 (*Runner*):** Utiliza uma imagem base leve (`python:3.11-slim`), copiando apenas as dependências compiladas e o código-fonte final. Isso reduz drasticamente o tamanho da imagem e diminui a superfície de ataque.

---

### 3. Registro e Versionamento de Imagens (AWS ECR)
* **Amazon Elastic Container Registry (ECR):** Atua como o repositório privado para hospedagem e versionamento das imagens Docker da aplicação[cite: 4].
* **Estratégia de Tagging:**
  * Cada imagem gerada no pipeline recebe a tag da **Hash do Commit (`SHA`)** para rastreabilidade auditável.
  * A versão estável atual recebe a tag **`latest`** para consumo automático durante a implantação.
* **Escaneamento de Vulnerabilidades:** Escaneamento automático ativado no *push* (*Scan on push*) para detectar vulnerabilidades conhecidas (CVEs) nas bibliotecas da imagem.

---

### 4. Pipeline de Integração e Entrega Contínua (GitHub Actions)
O fluxo de CI/CD é acionado automaticamente a cada *push* ou *pull request* na ramificação principal (`main`):

1. **Linting & Testes:** Execução da suíte de testes unitários com `pytest` e checagem de padrões de código[cite: 4].
2. **Autenticação Segura:** Autenticação na AWS utilizando **OpenID Connect (OIDC)**, eliminando a necessidade de credenciais estáticas (`AWS_ACCESS_KEY_ID`)[cite: 4].
3. **Build & Push:** Construção da imagem Docker e envio para o **Amazon ECR**[cite: 4].
4. **Deploy Automático:** Atualização do serviço na instância **Amazon EC2** executando o contêiner com a nova versão sem indisponibilidade (*Zero Downtime Deployment*)[cite: 2, 4].

---

### 5. Gestão Segura de Secrets
* **GitHub Secrets:** Dados sensíveis (como credenciais do MySQL, chaves JWT, tokens de API e variáveis de ambiente do Flask) são armazenados e criptografados no repositório[cite: 4].
* **Injeção em Tempo de Execução:** Durante o pipeline de CI/CD e a inicialização do contêiner Docker na EC2, os *secrets* são injetados diretamente como variáveis de ambiente na memória, sem nunca serem gravados no código-fonte ou salvos no histórico do Git[cite: 4].

Diagrama: https://docs.google.com/document/d/1ieg-9zm0ciKSQS6XEW6-9CeDwSGB5g31_KxOqqNfR3w/edit?usp=sharing
