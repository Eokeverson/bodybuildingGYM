import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-painel',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrls: ['../../assets/css/painel.css'],
  template: `
    <section class="admin-section" *ngIf="stats">
      <div class="container">
        <div class="admin-hero">
          <div>
            <span class="admin-badge">⚙ Admin</span>
            <div class="admin-title">PAINEL DE CONTROLE</div>
            <div style="color:var(--muted); font-size:.9rem; margin-top:4px;">
              {{ adminNome }} — visão geral do sistema
            </div>
          </div>
          <a href="javascript:void(0)" (click)="sair()" class="btn-sm-outline">Sair</a>
        </div>

        <div class="admin-nav">
          <a routerLink="/admin" class="active">Visão Geral</a>
          <a routerLink="/admin/alunos">Alunos</a>
          <a routerLink="/admin/instrutores">Instrutores</a>
          <a routerLink="/admin/planos">Planos</a>
        </div>

        <div class="row g-4">
          <div class="col-md-6 col-lg-3">
            <a routerLink="/admin/alunos" class="stat-card">
              <div class="stat-num">{{ stats.total_alunos }}</div>
              <div class="stat-label">Alunos Cadastrados</div>
              <div class="stat-action">Gerenciar →</div>
            </a>
          </div>
          <div class="col-md-6 col-lg-3">
            <a routerLink="/admin/instrutores" class="stat-card">
              <div class="stat-num">{{ stats.total_instrutores }}</div>
              <div class="stat-label">Instrutores Ativos</div>
              <div class="stat-action">Gerenciar →</div>
            </a>
          </div>
          <div class="col-md-6 col-lg-3">
            <a routerLink="/admin/planos" class="stat-card">
              <div class="stat-num">{{ stats.total_planos }}</div>
              <div class="stat-label">Planos Disponíveis</div>
              <div class="stat-action">Gerenciar →</div>
            </a>
          </div>
          <div class="col-md-6 col-lg-3">
            <div class="stat-card">
              <div class="stat-num">{{ stats.total_agendamentos }}</div>
              <div class="stat-label">Aulas Agendadas</div>
              <div class="stat-action" style="color:var(--muted)">Total ativo</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `
})
export class AdminPainelComponent implements OnInit {
  stats: any = null;
  adminNome = 'Admin';

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.api.user$.subscribe(u => { if (u) this.adminNome = u.nome; });
    this.api.getAdminPainel().subscribe({
      next: res => this.stats = res,
      error: () => this.router.navigate(['/login/instrutor'])
    });
  }

  sair() {
    this.api.logout().subscribe(() => this.router.navigate(['/']));
  }
}
