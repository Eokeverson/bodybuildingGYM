import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-planos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../../assets/css/planos.css'],
  template: `
    <section class="admin-section">
      <div class="container">
        <div class="admin-nav">
          <a routerLink="/admin">Visão Geral</a>
          <a routerLink="/admin/alunos">Alunos</a>
          <a routerLink="/admin/instrutores">Instrutores</a>
          <a routerLink="/admin/planos" class="active">Planos</a>
        </div>

        <div class="page-header">
          <h1>GERENCIAR PLANOS</h1>
          <p>{{ planos.length }} plano(s) cadastrado(s)</p>
        </div>

        <div class="criar-card">
          <div class="criar-title">+ Criar Novo Plano</div>
          <form (ngSubmit)="criar()">
            <div class="form-grid">
              <div class="field">
                <label>Nome do Plano</label>
                <input type="text" [(ngModel)]="nome" name="nome" placeholder="Ex: Plano Premium" required>
              </div>
              <div class="field">
                <label>Preço (R$)</label>
                <input type="number" step="0.01" [(ngModel)]="preco" name="preco" placeholder="89.90" required>
              </div>
              <div class="field form-full">
                <label>Vantagens (separadas por vírgula)</label>
                <textarea [(ngModel)]="vantagens" name="vantagens" rows="2" placeholder="Musculação, Spinning, Aulas coletivas" required></textarea>
              </div>
              <div class="field form-full">
                <label>Desvantagens (opcional, separadas por vírgula)</label>
                <textarea [(ngModel)]="desvantagens" name="desvantagens" rows="2" placeholder="Sem acesso à sauna, Sem nutricionista"></textarea>
              </div>
            </div>
            <button type="submit" class="btn-criar">Criar Plano</button>
          </form>
        </div>

        <div class="planos-grid" *ngIf="planos.length > 0; else vazio">
          <div class="plano-card" *ngFor="let plano of planos">
            <div class="plano-nome">{{ plano.nome | uppercase }}</div>
            <div class="plano-preco">R$ {{ plano.preco | number:'1.2-2' }}<span>/mês</span></div>
            <hr class="plano-divider">
            <ul class="plano-lista">
              <li *ngFor="let v of splitItems(plano.vantagens)"><span class="icon-v">✓</span> {{ v }}</li>
              <li *ngFor="let d of splitItems(plano.desvantagens)"><span class="icon-x">✗</span> <span style="color:var(--muted)">{{ d }}</span></li>
            </ul>
            <button type="button" class="btn-remover-plano" (click)="remover(plano)">Remover Plano</button>
            <a [routerLink]="['/admin/planos/editar', plano.id]" class="btn-editar"
               style="display:block; text-align:center; margin-top:8px;">Editar Plano</a>
          </div>
        </div>

        <ng-template #vazio>
          <div class="empty-state">
            <p style="font-size:2.5rem">📋</p>
            <p>Nenhum plano cadastrado. Crie o primeiro acima!</p>
          </div>
        </ng-template>
      </div>
    </section>
  `
})
export class AdminPlanosComponent implements OnInit {
  planos: any[] = [];
  nome = '';
  preco: number | null = null;
  vantagens = '';
  desvantagens = '';

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.carregar();
  }

  carregar() {
    this.api.getAdminPlanos().subscribe({
      next: res => this.planos = res.planos || [],
      error: () => this.router.navigate(['/login/instrutor'])
    });
  }

  splitItems(str: string): string[] {
    if (!str) return [];
    return str.split(',').map(s => s.trim()).filter(Boolean);
  }

  criar() {
    this.api.createAdminPlano({
      nome: this.nome,
      preco: this.preco,
      vantagens: this.vantagens,
      desvantagens: this.desvantagens
    }).subscribe({
      next: res => {
        this.api.flash(res.message, 'success');
        this.nome = '';
        this.preco = null;
        this.vantagens = '';
        this.desvantagens = '';
        this.carregar();
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao criar plano.', 'danger')
    });
  }

  remover(plano: any) {
    if (!confirm(`Remover o plano ${plano.nome}?`)) return;
    this.api.deleteAdminPlano(plano.id).subscribe({
      next: res => {
        this.api.flash(res.message, 'info');
        this.carregar();
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao remover plano.', 'danger')
    });
  }
}
