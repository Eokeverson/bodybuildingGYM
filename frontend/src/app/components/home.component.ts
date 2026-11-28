import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService, UserSession } from '../services/api.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrls: ['../../assets/css/index.css'],
  template: `
    <!-- HERO -->
    <section class="hero">
      <div class="hero-bg"></div>
      <div class="hero-overlay"></div>
      <div class="container hero-content">
        <div class="row">
          <div class="col-lg-8">
            <div class="hero-eyebrow">
              <img src="/assets/img/raio.png" class="logo-raio" alt="Raio"> Academia Premium
            </div>

            <h1 class="hero-title">
              FORJE SEU
              <span class="line-accent">MELHOR EU</span>
            </h1>

            <p class="hero-subtitle">
              Equipamentos de ponta, instrutores especializados e uma comunidade que te empurra além dos limites. Seu corpo é capaz de mais do que você imagina.
            </p>

            <div class="hero-cta">
              <a routerLink="/cadastro/aluno" class="btn-accent text-decoration-none">Começar Agora</a>
              <a href="#planos" class="btn-outline-accent text-decoration-none">Ver Planos</a>
            </div>

            <div class="hero-stats">
              <div class="stat-item">
                <div class="stat-num">500+</div>
                <div class="stat-label">Alunos Ativos</div>
              </div>
              <div class="stat-item">
                <div class="stat-num">15+</div>
                <div class="stat-label">Instrutores</div>
              </div>
              <div class="stat-item">
                <div class="stat-num">10+</div>
                <div class="stat-label">Anos de Experiência</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FEATURES -->
    <section class="features">
      <div class="container">
        <div class="text-center mb-5">
          <p class="section-label">Por que a IronFit?</p>
          <h2 class="section-title">O QUE NOS DIFERENCIA</h2>
        </div>

        <div class="row g-4">
          <div class="col-md-6 col-lg-3">
            <div class="feature-card">
              <div class="feature-title">EQUIPAMENTOS TOP</div>
              <p class="feature-text">Aparelhos de última geração renovados constantemente para garantir o melhor treino.</p>
            </div>
          </div>
          <div class="col-md-6 col-lg-3">
            <div class="feature-card">
              <div class="feature-title">INSTRUTORES CERTIFICADOS</div>
              <p class="feature-text">Profissionais qualificados que montam seu treino personalizado e acompanham sua evolução.</p>
            </div>
          </div>
          <div class="col-md-6 col-lg-3">
            <div class="feature-card">
              <div class="feature-title">HORÁRIOS FLEXÍVEIS</div>
              <p class="feature-text">Abertos de segunda a sábado com turnos manhã, tarde e noite para encaixar na sua rotina.</p>
            </div>
          </div>
          <div class="col-md-6 col-lg-3">
            <div class="feature-card">
              <div class="feature-title">RESULTADOS REAIS</div>
              <p class="feature-text">Metodologia comprovada com acompanhamento mensal de evolução física.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- PLANOS -->
    <section class="planos" id="planos">
      <div class="container">
        <div class="text-center mb-5">
          <p class="section-label">Escolha o seu</p>
          <h2 class="section-title">PLANOS DISPONÍVEIS</h2>
          <p class="mt-3" style="color: var(--muted); max-width: 480px; margin: 12px auto 0;">
            Planos pensados para todos os perfis. Sem letras miúdas, sem surpresas.
          </p>
        </div>

        <div class="row g-4 justify-content-center" *ngIf="planos.length > 0; else semPlanos">
          <div class="col-md-6 col-lg-4" *ngFor="let plano of planos; let idx = index">
            <div class="plano-card" [class.destaque]="idx === 1">
              <span class="badge-destaque" *ngIf="idx === 1">Mais Popular</span>

              <div class="plano-nome">{{ plano.nome | uppercase }}</div>
              <div class="plano-preco">
                R$ {{ plano.preco | number:'1.2-2' }}<span>/mês</span>
              </div>

              <hr class="plano-divider">

              <ul class="plano-lista">
                <ng-container *ngIf="plano.vantagens">
                  <li *ngFor="let v of splitItems(plano.vantagens)">
                    <span class="icon-v">✓</span> {{ v }}
                  </li>
                </ng-container>
                <ng-container *ngIf="plano.desvantagens">
                  <li *ngFor="let d of splitItems(plano.desvantagens)">
                    <span class="icon-x">✗</span> <span style="color: var(--muted)">{{ d }}</span>
                  </li>
                </ng-container>
              </ul>

              <a *ngIf="user; else escolherBtn" [routerLink]="getDashLink()" class="btn-accent w-100 text-center text-decoration-none d-block">
                Já sou membro
              </a>
              <ng-template #escolherBtn>
                <a routerLink="/cadastro/aluno" class="btn-accent w-100 text-center text-decoration-none d-block">
                  Escolher plano
                </a>
              </ng-template>
            </div>
          </div>
        </div>

        <ng-template #semPlanos>
          <div class="plano-vazio">
            <p style="font-size: 2rem; margin-bottom: 8px"><img src="/assets/img/construcao.png" width="40px" alt="Em construção"></p>
            <p>Nenhum plano cadastrado ainda.</p>
          </div>
        </ng-template>
      </div>
    </section>

    <!-- CTA FINAL -->
    <section class="cta-section" *ngIf="!user">
      <div class="container">
        <p class="section-label">Não espere mais</p>
        <h2 class="section-title mb-3">PRONTO PARA COMEÇAR?</h2>
        <p style="color: var(--muted); max-width: 400px; margin: 0 auto 36px;">
          Cadastre-se hoje e dê o primeiro passo rumo à sua melhor versão.
        </p>
        <div class="hero-cta">
          <a routerLink="/cadastro/aluno" class="btn-accent text-decoration-none">Criar Conta Grátis</a>
          <a routerLink="/login/aluno" class="btn-outline-accent text-decoration-none">Já tenho conta</a>
        </div>
      </div>
    </section>
  `
})
export class HomeComponent implements OnInit {
  planos: any[] = [];
  user: UserSession | null = null;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.user$.subscribe(u => this.user = u);
    this.api.getPlanosPublicos().subscribe({
      next: res => this.planos = res.planos || [],
      error: () => {}
    });
  }

  splitItems(str: string): string[] {
    return str.split(',').map(s => s.trim()).filter(Boolean);
  }

  getDashLink(): string {
    if (!this.user) return '/';
    if (this.user.role === 'admin') return '/admin';
    if (this.user.role === 'instrutor') return '/instrutor/dashboard';
    return '/aluno/dashboard';
  }
}
