import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-dashboard-instrutor',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styleUrls: ['../../assets/css/dashboardinstrutor.css'],
  template: `
    <section class="dash-section" *ngIf="dados">
      <div class="container">
        <div class="dash-hero">
          <div>
            <div class="dash-hello">OLÁ, INSTRUTOR <span>{{ dados.instrutor.nome | uppercase }}</span>!</div>
            <div class="dash-hero-sub">Sua agenda de aulas da semana</div>
          </div>
          <div style="display:flex; gap:10px; align-items:center;">
            <a routerLink="/instrutor/editar-perfil" class="btn-sm-outline">✏ Editar Perfil</a>
            <a href="javascript:void(0)" (click)="sair()" class="btn-sm-outline">Sair</a>
          </div>
        </div>

        <div class="row g-3 mb-4">
          <div class="col-4">
            <div class="stat-card">
              <div class="stat-num">{{ dados.total_alunos }}</div>
              <div class="stat-label">Alunos</div>
            </div>
          </div>
          <div class="col-4">
            <div class="stat-card">
              <div class="stat-num">{{ dados.horarios_livres }}</div>
              <div class="stat-label">Horários Livres</div>
            </div>
          </div>
          <div class="col-4">
            <div class="stat-card">
              <div class="stat-num">{{ dados.total_slots }}</div>
              <div class="stat-label">Total de Slots</div>
            </div>
          </div>
        </div>

        <div class="agenda-card">
          <div class="agenda-title">Agenda Semanal</div>

          <div class="slots-grid">
            <div *ngFor="let s of dados.slots" class="slot-item" [ngClass]="s.ocupado ? 'ocupado' : 'livre'">
              <div class="slot-horario" [class.livre-bg]="!s.ocupado">
                {{ s.hora_inicio }}<br>
                <small style="font-family:var(--font-body); font-size:.7rem; font-weight:400">
                  às {{ s.hora_fim }}
                </small>
              </div>
              <div>
                <ng-container *ngIf="s.ocupado; else livreTpl">
                  <div class="slot-aluno-nome">{{ s.aluno.nome }}</div>
                  <div class="slot-aluno-email">{{ s.aluno.email }}</div>
                </ng-container>
                <ng-template #livreTpl>
                  <div class="slot-livre-text">Horário livre</div>
                </ng-template>
              </div>
            </div>
          </div>

          <div class="empty-state" *ngIf="dados.total_alunos === 0">
            <p>Nenhum aluno agendado ainda.</p>
            <p style="font-size:.85rem; margin-top:4px;">Seus horários aparecerão aqui quando alunos agendarem com você.</p>
          </div>
        </div>
      </div>
    </section>
  `
})
export class DashboardInstrutorComponent implements OnInit {
  dados: any = null;

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.api.getDashboardInstrutor().subscribe({
      next: res => {
        if (res.instrutor?.is_admin) {
          this.router.navigate(['/admin']);
          return;
        }
        this.dados = res;
      },
      error: () => this.router.navigate(['/login/instrutor'])
    });
  }

  sair() {
    this.api.logout().subscribe(() => this.router.navigate(['/']));
  }
}
