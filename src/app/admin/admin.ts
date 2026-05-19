import { Component, OnInit, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Usuario } from '../usuario';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.html',
  standalone: false,
  styleUrl: './admin.css'
})
export class Admin implements OnInit {

  apiURL = 'http://localhost:3000';
  listaUsuarios = signal<Usuario[]>([]);
  usuarioEmEdicao = signal<Usuario | null>(null);
  mensagem = signal('');

  campoNome = '';
  campoSenha = '';

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit() {
    // Só roda no browser, nunca no Node.js do SSR
    if (isPlatformBrowser(this.platformId)) {
      this.READ_usuarios();
    }
  }

  private getHeaders(): HttpHeaders {
    if (!isPlatformBrowser(this.platformId)) {
      return new HttpHeaders();
    }
    const tokenObj = localStorage.getItem('tokenJWT');
    const token = tokenObj ? JSON.parse(tokenObj).token : '';
    return new HttpHeaders().set('id-token', token);
  }

  READ_usuarios() {
    this.http.get<Usuario[]>(`${this.apiURL}/api/users`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: resultado => this.listaUsuarios.set(resultado),
      error: () => this.mensagem.set('Erro ao carregar usuários.')
    });
  }

  CREATE_usuario() {
    if (!this.campoNome || !this.campoSenha) {
      this.mensagem.set('Preencha nome e senha.');
      return;
    }
    const novo = new Usuario(this.campoNome, this.campoSenha);
    this.http.post<Usuario>(`${this.apiURL}/api/users`, novo,
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        this.mensagem.set(`Usuário "${this.campoNome}" criado!`);
        this.campoNome = '';
        this.campoSenha = '';
        this.READ_usuarios();
      },
      error: e => this.mensagem.set('Erro: ' + e.error.message)
    });
  }

  iniciarEdicao(usuario: Usuario) {
    this.usuarioEmEdicao.set({ ...usuario });
  }

  UPDATE_usuario() {
    const u = this.usuarioEmEdicao();
    if (!u) return;
    this.http.patch<Usuario>(`${this.apiURL}/api/users/${u._id}`,
      { nome: u.nome, senha: u.senha },
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        this.mensagem.set('Usuário atualizado!');
        this.usuarioEmEdicao.set(null);
        this.READ_usuarios();
      },
      error: e => this.mensagem.set('Erro: ' + e.error.message)
    });
  }

  DELETE_usuario(usuario: Usuario) {
    if (!confirm(`Remover "${usuario.nome}"?`)) return;
    this.http.delete(`${this.apiURL}/api/users/${usuario._id}`,
      { headers: this.getHeaders() }
    ).subscribe({
      next: () => {
        this.mensagem.set(`Usuário "${usuario.nome}" removido.`);
        this.READ_usuarios();
      },
      error: e => this.mensagem.set('Erro: ' + e.error.message)
    });
  }

  cancelarEdicao() {
    this.usuarioEmEdicao.set(null);
  }
}