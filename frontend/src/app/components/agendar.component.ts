import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-agendar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  styleUrls: ['../../assets/css/agenda.css'],
  template: `
    <section class="agendar-section">
      <div class="container">
        <a routerLink="/aluno/dashboard" class="voltar-link">← Voltar ao dashboard</a>

        <div class="agendar-card">
          <div class="card-title">AGENDAR AULA</div>
          <p class="card-sub">Escolha um instrutor e um horário disponível.</p>

          <form (ngSubmit)="confirmar()" *ngIf="instrutores.length > 0; else semInst">
            <div class="field">
              <label>Instrutor</label>
              <select [(ngModel)]="selectedInstrutorId" name="id_instrutor" (change)="onInstrutorChange()">
                <option *ngFor="let inst of instrutores" [ngValue]="inst.id">{{ inst.nome }}</option>
              </select>

              <div class="instrutor-preview" *ngIf="instrutorAtual">
                <div class="inst-avatar">{{ instrutorAtual.inicial }}</div>
                <div>
                  <div class="inst-nome">{{ instrutorAtual.nome }}</div>
                  <div class="inst-slots">{{ instrutorAtual.slots_livres.length }} horário(s) disponível(is)</div>
                </div>
              </div>
            </div>

            <div class="field">
              <label>Horário</label>
              <select [(ngModel)]="selectedSlot" name="slot">
                <option *ngFor="let s of instrutorAtual?.slots_livres" [ngValue]="s.slot">{{ s.horario }}</option>
              </select>
              <div class="field-error" *ngIf="instrutorAtual && instrutorAtual.slots_livres.length === 0">
                Este instrutor não possui horários disponíveis.
              </div>
            </div>

            <button type="submit" class="btn-submit" [disabled]="!selectedSlot">Agendar</button>
          </form>

          <ng-template #semInst>
            <p style="color:var(--muted)">Não há instrutores disponíveis no momento.</p>
          </ng-template>
        </div>
      </div>
    </section>
  `
})
export class AgendarComponent implements OnInit {
  instrutores: any[] = [];
  selectedInstrutorId: number | null = null;
  selectedSlot: number | null = null;

  constructor(private api: ApiService, private router: Router) {}

  get instrutorAtual() {
    return this.instrutores.find(i => i.id === this.selectedInstrutorId) || null;
  }

  ngOnInit(): void {
    this.api.getAgendarDados().subscribe({
      next: res => {
        this.instrutores = res.instrutores || [];
        if (this.instrutores.length > 0) {
          this.selectedInstrutorId = this.instrutores[0].id;
          this.onInstrutorChange();
        }
      },
      error: err => {
        this.api.flash(err.error?.error || 'Não foi possível carregar agenda.', 'warning');
        this.router.navigate(['/aluno/dashboard']);
      }
    });
  }

  onInstrutorChange() {
    const inst = this.instrutorAtual;
    this.selectedSlot = inst && inst.slots_livres.length > 0 ? inst.slots_livres[0].slot : null;
  }

  confirmar() {
    if (!this.selectedInstrutorId || !this.selectedSlot) return;
    this.api.agendarAula({ id_instrutor: this.selectedInstrutorId, slot: this.selectedSlot }).subscribe({
      next: res => {
        this.api.flash(res.message, 'success');
        this.router.navigate(['/aluno/dashboard']);
      },
      error: err => this.api.flash(err.error?.error || 'Erro ao agendar.', 'danger')
    });
  }
}
