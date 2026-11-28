import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

export interface UserSession {
  id: number;
  nome: string;
  email: string;
  telefone: string;
  role: 'aluno' | 'instrutor' | 'admin';
  is_admin: boolean;
  id_plano?: number | null;
}

export interface FlashMsg {
  category: 'success' | 'danger' | 'warning' | 'info';
  text: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private userSubject = new BehaviorSubject<UserSession | null>(null);
  user$ = this.userSubject.asObservable();

  private flashSubject = new BehaviorSubject<FlashMsg[]>([]);
  flash$ = this.flashSubject.asObservable();

  constructor(private http: HttpClient) {}

  get currentUser(): UserSession | null {
    return this.userSubject.value;
  }

  flash(text: string, category: 'success' | 'danger' | 'warning' | 'info' = 'info') {
    const current = this.flashSubject.value;
    const msg: FlashMsg = { category, text };
    this.flashSubject.next([...current, msg]);
    setTimeout(() => {
      this.flashSubject.next(this.flashSubject.value.filter(m => m !== msg));
    }, 4000);
  }

  checkSession(): Observable<any> {
    return this.http.get<any>('/api/auth/me', { withCredentials: true }).pipe(
      tap(res => this.userSubject.next(res.authenticated ? res.user : null))
    );
  }

  getPlanosPublicos(): Observable<any> {
    return this.http.get<any>('/api/planos', { withCredentials: true });
  }

  cadastro(tipo: 'aluno' | 'instrutor', payload: any): Observable<any> {
    return this.http.post<any>(`/api/cadastro/${tipo}`, payload, { withCredentials: true });
  }

  login(tipo: 'aluno' | 'instrutor', payload: any): Observable<any> {
    return this.http.post<any>(`/api/login/${tipo}`, payload, { withCredentials: true }).pipe(
      tap(res => {
        if (res.user) this.userSubject.next(res.user);
      })
    );
  }

  logout(): Observable<any> {
    return this.http.post<any>('/api/logout', {}, { withCredentials: true }).pipe(
      tap(() => this.userSubject.next(null))
    );
  }

  // Aluno
  getDashboardAluno(): Observable<any> {
    return this.http.get<any>('/api/aluno/dashboard', { withCredentials: true });
  }
  escolherPlano(id_plano: number): Observable<any> {
    return this.http.post<any>('/api/aluno/escolher-plano', { id_plano }, { withCredentials: true }).pipe(
      tap(res => { if (res.user) this.userSubject.next(res.user); })
    );
  }
  trocarPlano(id_plano: number): Observable<any> {
    return this.http.post<any>('/api/aluno/trocar-plano', { id_plano }, { withCredentials: true }).pipe(
      tap(res => { if (res.user) this.userSubject.next(res.user); })
    );
  }
  getAgendarDados(): Observable<any> {
    return this.http.get<any>('/api/aluno/agendar', { withCredentials: true });
  }
  agendarAula(payload: { id_instrutor: number; slot: number }): Observable<any> {
    return this.http.post<any>('/api/aluno/agendar', payload, { withCredentials: true });
  }
  cancelarAula(): Observable<any> {
    return this.http.post<any>('/api/aluno/cancelar-aula', {}, { withCredentials: true });
  }
  cancelarInscricao(): Observable<any> {
    return this.http.post<any>('/api/aluno/cancelar-inscricao', {}, { withCredentials: true }).pipe(
      tap(() => this.userSubject.next(null))
    );
  }

  // Perfil
  editarPerfil(payload: any): Observable<any> {
    return this.http.put<any>('/api/perfil', payload, { withCredentials: true }).pipe(
      tap(res => { if (res.user) this.userSubject.next(res.user); })
    );
  }

  // Instrutor
  getDashboardInstrutor(): Observable<any> {
    return this.http.get<any>('/api/instrutor/dashboard', { withCredentials: true });
  }

  // Admin
  getAdminPainel(): Observable<any> {
    return this.http.get<any>('/api/admin/painel', { withCredentials: true });
  }
  getAdminAlunos(): Observable<any> {
    return this.http.get<any>('/api/admin/alunos', { withCredentials: true });
  }
  getAdminAluno(id: number): Observable<any> {
    return this.http.get<any>(`/api/admin/alunos/${id}`, { withCredentials: true });
  }
  updateAdminAluno(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`/api/admin/alunos/${id}`, payload, { withCredentials: true });
  }
  deleteAdminAluno(id: number): Observable<any> {
    return this.http.delete<any>(`/api/admin/alunos/${id}`, { withCredentials: true });
  }

  getAdminInstrutores(): Observable<any> {
    return this.http.get<any>('/api/admin/instrutores', { withCredentials: true });
  }
  getAdminInstrutor(id: number): Observable<any> {
    return this.http.get<any>(`/api/admin/instrutores/${id}`, { withCredentials: true });
  }
  updateAdminInstrutor(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`/api/admin/instrutores/${id}`, payload, { withCredentials: true });
  }
  deleteAdminInstrutor(id: number): Observable<any> {
    return this.http.delete<any>(`/api/admin/instrutores/${id}`, { withCredentials: true });
  }

  getAdminPlanos(): Observable<any> {
    return this.http.get<any>('/api/admin/planos', { withCredentials: true });
  }
  createAdminPlano(payload: any): Observable<any> {
    return this.http.post<any>('/api/admin/planos', payload, { withCredentials: true });
  }
  getAdminPlano(id: number): Observable<any> {
    return this.http.get<any>(`/api/admin/planos/${id}`, { withCredentials: true });
  }
  updateAdminPlano(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`/api/admin/planos/${id}`, payload, { withCredentials: true });
  }
  deleteAdminPlano(id: number): Observable<any> {
    return this.http.delete<any>(`/api/admin/planos/${id}`, { withCredentials: true });
  }
}
