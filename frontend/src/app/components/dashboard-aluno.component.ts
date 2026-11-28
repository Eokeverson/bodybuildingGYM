import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-dashboard-aluno',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrls: ['../../assets/css/dashboard.css'],
  template: `
    <section class="dash-section" *ngIf="dados">
      <div class="container">
        <!-- Header -->
        <div class="dash-hero">
          <div>
            <div class="dash-hello">OLÁ, <span>{{ dados.aluno.nome | uppercase }}</span>!</div>
            <div class="dash-hero-sub">Bem-vindo à sua área de membro IronFit</div>
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            <a routerLink="/aluno/editar-perfil" class="btn-sm-outline">✏ Editar Perfil</a>
            <a href="javascript:void(0)" (click)="sair()" class="btn-sm-outline">Sair</a>
          </div>
        </div>

        <!-- Cards de status -->
        <div class="row g-3 mb-4">
          <div class="col-md-4">
            <div class="status-card">
              <div class="status-card-label">Plano Atual</div>
              <div class="status-card-value">{{ dados.plano?.nome }}</div>
              <div class="status-card-sub">
                <span class="status-dot dot-green"></span>
                R$ {{ dados.plano?.preco | number:'1.2-2' }}/mês
              </div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="status-card">
              <div class="status-card-label">Aula com Instrutor</div>
              <ng-container *ngIf="dados.agendamento; else semAulaCard">
                <div class="status-card-value">{{ dados.agendamento.instrutor_nome }}</div>
                <div class="status-card-sub">
                  <span class="status-dot dot-green"></span>
                  {{ dados.agendamento.horario }}
                </div>
              </ng-container>
              <ng-template #semAulaCard>
                <div class="status-card-value" style="color:var(--muted)">Nenhuma</div>
                <div class="status-card-sub">
                  <span class="status-dot dot-orange"></span>
                  Agende um horário
                </div>
              </ng-template>
            </div>
          </div>
          <div class="col-md-4">
            <div class="status-card">
              <div class="status-card-label">Membro ID</div>
              <div class="status-card-value">#{{ dados.aluno.id }}</div>
              <div class="status-card-sub">
                <span class="status-dot dot-green"></span>
                Conta ativa
              </div>
            </div>
          </div>
        </div>

        <div class="row g-4">
          <!-- Coluna esquerda: Plano + Aula -->
          <div class="col-lg-7">
            <div class="action-card mb-4">
              <div class="action-card-title">Meu Plano</div>
              <div class="instrutor-item">
                <div>
                  <div class="instrutor-nome">{{ dados.plano?.nome }}</div>
                  <div class="instrutor-slots">R$ {{ dados.plano?.preco | number:'1.2-2' }}/mês</div>
                </div>
                <a routerLink="/aluno/trocar-plano" class="btn-sm-outline">Trocar Plano</a>
              </div>
            </div>

            <div class="action-card">
              <div class="action-card-title">Minha Aula com Instrutor</div>
              <div class="agend-ativo" *ngIf="dados.agendamento; else agendarBloco">
                <div class="agend-info">
                  <div class="agend-nome">{{ dados.agendamento.instrutor_nome }}</div>
                  <div class="agend-horario">{{ dados.agendamento.horario }}</div>
                </div>
                <button type="button" class="btn-sm-danger" (click)="cancelarAula()">Cancelar Aula</button>
              </div>
              <ng-template #agendarBloco>
                <p style="color:var(--muted); font-size:.9rem; margin-bottom:16px;">
                  Você ainda não agendou uma aula com instrutor.
                </p>
                <a routerLink="/aluno/agendar" class="btn-sm-accent">Agendar Agora</a>
              </ng-template>
            </div>
          </div>

          <!-- Coluna direita: Instrutores disponíveis -->
          <div class="col-lg-5">
            <div class="action-card">
              <div class="action-card-title">Instrutores Disponíveis</div>
              <ng-container *ngIf="dados.instrutores?.length > 0; else semInst">
                <div class="instrutor-item" *ngFor="let inst of dados.instrutores">
                  <div>
                    <div class="instrutor-nome">{{ inst.nome }}</div>
                    <div class="instrutor-slots">{{ inst.qtd_slots_livres }} horário(s) livre(s)</div>
                  </div>
                  <a *ngIf="!dados.agendamento" routerLink="/aluno/agendar" class="btn-sm-accent">Agendar</a>
                </div>
              </ng-container>
              <ng-template #semInst>
                <p style="color:var(--muted); font-size:.9rem;">Nenhum instrutor cadastrado ainda.</p>
              </ng-template>
            </div>
          </div>
        </div>

        <!-- Zona de perigo -->
        <div class="danger-zone">
          <div>
            <strong>Cancelar inscrição</strong>
            <p>Isso irá remover seu plano e cancelar todas as suas aulas agendadas.</p>
          </div>
          <button type="button" class="btn-cancelar-inscricao" (click)="cancelarInscricao()">
            Cancelar Inscrição
          </button>
        </div>
      </div>
    </section>
  `
})
export class DashboardAlunoComponent implements OnInit {
  dados: any = null;

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar() {
    this.api.getDashboardAluno().subscribe({
      next: res => {
        if (res.needs_plan) {
          this.router.navigate(['/aluno/escolher-plano']);
          return;
        }
        this.dados = res;
      },
      error: () => this.router.navigate(['/login/aluno'])
    });
  }

  cancelarAula() {
    if (!confirm('Cancelar esta aula?')) return;
    this.api.cancelarAula().subscribe({
      next: res => {
        this.api.flash(res.message, 'info');
        this.carregar();
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao cancelar.', 'danger')
    });
  }

  cancelarInscricao() {
    if (!confirm('Tem certeza? Esta ação não pode ser desfeita.')) return;
    this.api.cancelarInscricao().subscribe({
      next: res => {
        this.api.flash(res.message, 'info');
        this.router.navigate(['/']);
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao cancelar.', 'danger')
    });
  }

  sair() {
    this.api.logout().subscribe(() => this.router.navigate(['/']));
  }
}
