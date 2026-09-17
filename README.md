Arquitetura Cloud e Estimativa de Custos: Sistema de Gestão de Academia📝 Visão Geral do ProjetoEste projeto consiste no planejamento e design da infraestrutura em nuvem para um Sistema de Gestão de Academia, desenvolvido como um Trabalho de Desenvolvimento Estruturado (TDE) na disciplina de Computação em Nuvem.  A arquitetura foi desenhada segundo o modelo de três camadas (Tiered Architecture), priorizando a desacoplagem dos componentes, o isolamento de rede, a segurança em profundidade (Defense in Depth) e a otimização de custos para a fase de validação acadêmica.  🛠️ Tecnologias Base & StackBackend: Python com framework Flask.  Mapeamento Objeto-Relacional (ORM) & Templates: SQLAlchemy e Jinja2.  Isolamento de Ambiente: Contêineres Docker para padronização e facilidade de implantação.  Infraestrutura em Nuvem: AWS (Amazon Web Services) na região US East (N. Virginia).  🏗️ Arquitetura de Nuvem e Rede (VPC)A infraestrutura é isolada através de uma AWS Virtual Private Cloud (VPC) no bloco de endereçamento CIDR 10.0.0.0/16, dividida em sub-redes públicas e privadas para garantir o controle rigoroso de tráfego.                                  INTERNET
                                   │
                                   ▼
                  ┌─────────────────────────────────┐
                  │        AWS WAF (Firewall)       │
                  └─────────────────────────────────┘
                                   │
                                   ▼
    VPC (10.0.0.0/16)              │
   ┌───────────────────────────────┼───────────────────────────────┐
   │ SUB-REDE PÚBLICA              ▼                               │
   │ ┌───────────────────────────────────────────────────────────┐ │
   │ │            Application Load Balancer (ALB)                │ │
   │ └───────────────────────────────────────────────────────────┘ │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA (APLICAÇÃO)  │                               │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon EC2 (Docker / Flask)                             │   │
   │ │ (Auto Scaling: Mín 1 | Máx 3 instâncias)                │   │
   │ └─────────────────────────────┬───────────────────────────┘   │
   │                               │                               │
   │───────────────────────────────┼───────────────────────────────│
   │ SUB-REDE PRIVADA (DADOS)      │                               │
   │ ┌─────────────────────────────▼───────────────────────────┐   │
   │ │ Amazon RDS for MySQL (Single-AZ)                        │   │
   │ └─────────────────────────────────────────────────────────┘   │
   └───────────────────────────────────────────────────────────────┘
1. Camada de Rede (VPC e Sub-redes)VPC (10.0.0.0/16): Cercado digital que isola os recursos da conta.  Sub-rede Pública (10.0.1.0/24): Conectada ao Internet Gateway (IGW), abriga o Application Load Balancer (ALB) e o AWS WAF.  Sub-rede Privada de Aplicação (10.0.2.0/24): Hospeda os servidores de aplicação Amazon EC2. Não expõe IP público diretamente para a internet.  Sub-rede Privada de Banco de Dados (10.0.3.0/24): Totalmente isolada, contendo apenas a instância do Amazon RDS.  2. Grupos de Segurança (Security Groups)SG-ALB: Libera as portas 80 (HTTP) e 443 (HTTPS) para a internet (0.0.0.0/0).SG-EC2: Libera a porta da aplicação (ex: 5000 / 80) somente vindo da origem do SG-ALB.  SG-RDS: Libera a porta 3306 (MySQL) somente vindo da origem do SG-EC2.  🔒 Planejamento de Segurança CloudA segurança é dividida no modelo de Defesa em Profundidade:Borda / Infraestrutura (AWS WAF & ALB):Anexado diretamente ao Load Balancer.  Regra 1: Bloqueio de injeções de código malicioso (SQL Injection).  Regra 2: Mitigação de ataques de volumetria de rede (DDoS).  Camada de Aplicação (Código Flask):WTForms: Proteção e validação contra Cross-Site Request Forgery (CSRF) de forma nativa e gratuita no código.  SQLAlchemy: Proteção contra SQL Injection no nível de código via consultas parametrizadas (ORM).📈 Planejamento de Escalonamento (Scaling Strategy)Fase de Validação/Início (Scale Up): Escalonamento vertical manual, ajustando o tipo de instância EC2 em caso de gargalos nos testes.  Fase de Produção (Scale Out): Escalonamento horizontal automático via Amazon EC2 Auto Scaling.  Mínimo: 1 Instância EC2.  Máximo: 3 Instâncias EC2 (Teto orçamentário para proteção financeira).  Gatilho (Metric Trigger): Aumento automático de instância ao atingir uso de CPU > 75%[cite: 2].💰 Estimativa e Análise Financeira (AWS Pricing Calculator)Resumo exportado da Calculadora de Preços da AWS (us-east-1):Custo Inicial: $0,00 USD (Modelo Pay-as-you-go / Sob Demanda)  Custo Mensal Estimado: ~$80,65 USD  Custo Anual Estimado: ~$967,80 USD  Detalhamento Mensal por Serviço:Serviço AWSConfiguração UtilizadaCusto Mensal EstimadoAmazon RDS for MySQLdb.t2.micro / db.t3.micro, Single-AZ, 20 GB SSD (gp2), 100% Utilized  ~$54,86 USD  Elastic Load Balancing (ALB)1 Application Load Balancer, configurações mínimas de LCU  ~$16,66 USD  AWS Web Application Firewall (WAF)1 Web ACL, 2 regras personalizadas (SQLi e DDoS)  ~$7,60 USD  Amazon EC2Instância Linux (t4g.nano / t2.micro), modelo Sob Demanda (730 hrs/mês)  ~$1,53 USD  
