import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-escolher-plano',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrls: ['../../assets/css/escolherPlano.css'],
  template: `
    <section class="planos-section">
      <div class="container">
        <a *ngIf="modoTroca" routerLink="/aluno/dashboard" class="voltar-link">← Voltar ao dashboard</a>

        <div class="page-header">
          <p class="section-label">{{ modoTroca ? 'Mudar de plano' : 'Primeiro passo' }}</p>
          <h1 class="section-title">{{ modoTroca ? 'TROCAR PLANO' : 'ESCOLHA SEU PLANO' }}</h1>
          <p *ngIf="modoTroca && planoAtualId" style="color: var(--muted); margin-top: 12px;">
            Selecione abaixo o novo plano desejado.
          </p>
          <p *ngIf="!modoTroca" style="color: var(--muted); margin-top: 12px; max-width: 400px; margin-inline: auto;">
            Bem-vindo! Escolha um plano para acessar sua área de membro.
          </p>
        </div>

        <div class="row g-4 justify-content-center">
          <div class="col-md-6 col-lg-4" *ngFor="let plano of planos">
            <div class="plano-card" [class.atual]="planoAtualId === plano.id">
              <span class="badge-atual" *ngIf="planoAtualId === plano.id">✓ Plano Atual</span>

              <div class="plano-nome">{{ plano.nome | uppercase }}</div>
              <div class="plano-preco">
                R$ {{ plano.preco | number:'1.2-2' }}<span>/mês</span>
              </div>

              <hr class="plano-divider">

              <ul class="plano-lista">
                <li *ngFor="let v of splitItems(plano.vantagens)"><span class="icon-v">✓</span> {{ v }}</li>
                <li *ngFor="let d of splitItems(plano.desvantagens)">
                  <span class="icon-x">✗</span> <span style="color:var(--muted)">{{ d }}</span>
                </li>
              </ul>

              <button *ngIf="planoAtualId === plano.id" class="btn-escolher btn-escolher-disabled" disabled>
                Plano Atual
              </button>
              <button *ngIf="planoAtualId !== plano.id"
                      type="button"
                      (click)="selecionar(plano.id)"
                      [class]="modoTroca ? 'btn-escolher btn-escolher-outline' : 'btn-escolher btn-escolher-primary'">
                {{ modoTroca ? 'Trocar para este' : 'Escolher este plano' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `
})
export class EscolherPlanoComponent implements OnInit {
  planos: any[] = [];
  modoTroca = false;
  planoAtualId: number | null = null;

  constructor(private route: ActivatedRoute, private router: Router, private api: ApiService) {}

  ngOnInit(): void {
    this.modoTroca = this.route.snapshot.data['modo'] === 'trocar';
    this.api.checkSession().subscribe(res => {
      if (!res.authenticated) {
        this.router.navigate(['/login/aluno']);
        return;
      }
      this.planoAtualId = res.user.id_plano || null;
    });
    this.api.getPlanosPublicos().subscribe(res => {
      this.planos = res.planos || [];
    });
  }

  splitItems(str: string): string[] {
    if (!str) return [];
    return str.split(',').map(s => s.trim()).filter(Boolean);
  }

  selecionar(idPlano: number) {
    const req = this.modoTroca ? this.api.trocarPlano(idPlano) : this.api.escolherPlano(idPlano);
    req.subscribe({
      next: res => {
        this.api.flash(res.message, 'success');
        this.router.navigate(['/aluno/dashboard']);
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao selecionar plano.', 'danger')
    });
  }
}
