import { AsyncPipe, NgIf } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Auth, User, user } from '@angular/fire/auth';
import { Router } from '@angular/router';
import { SidebarService } from '../../../services/sidebar-service';
import { PerfilFormComponent } from '../../perfil/form/perfil-form-component';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-navigation-component',
  imports: [
    NgIf,
    AsyncPipe,
    PerfilFormComponent
  ],
  templateUrl: './navigation-component.html',
  styleUrl: './navigation-component.css',
})
export class NavigationComponent {
  private router = inject(Router);
  private auth = inject(Auth);
  sidebarService = inject(SidebarService);

  usuario$ = user(this.auth);
  currentUser = toSignal(this.usuario$);

  isModalOpen = signal(false);
  selectedUser = signal<any | null>(null);

  openPerfilModal() {
    this.selectedUser.set(this.currentUser());
    this.isModalOpen.set(true);
  }

  closePerfil() {
    console.log('Cerrando modal...');
    this.isModalOpen.set(false);
    this.selectedUser.set(null);
  }

  cerrarSesion() {
    try {
      this.auth.signOut().then(() => {
        this.router.navigateByUrl('/auth');
      });
    } catch (error) {
      console.error('Error al cerrar sesión', error);
    }
  }
}
