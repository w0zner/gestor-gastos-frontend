import { Component, inject } from '@angular/core';
import { Auth, GoogleAuthProvider, signInWithPopup, signOut, user } from '@angular/fire/auth';
import { Router } from '@angular/router';
import { version } from '../../../../../package.json'
import { ToastService } from '../../../services/toast-service';

@Component({
  selector: 'app-auth-component',
  imports: [],
  templateUrl: './auth-component.html',
  styleUrl: './auth-component.css',
})

export class AuthComponent {
  private auth = inject(Auth);
  private router = inject(Router);
  toastService = inject(ToastService)
  appVersion = version

  loginConGoogle() {
    const provider = new GoogleAuthProvider();
    signInWithPopup(this.auth, provider)
      .then((result) => {
        console.log('DATA ', result)
        console.log('Usuario logueado con éxito', result.user.email);
        console.log("Bienvenido")
        this.router.navigateByUrl("/inicio")
      })
      .catch((error) => {
        this.toastService.error('Error inesperado al conectarse al servicio')
        console.error('Error al loguear', error)
      });
  }
}
