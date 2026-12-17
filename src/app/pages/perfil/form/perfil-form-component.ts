import { DatePipe, JsonPipe } from '@angular/common';
import { Component, computed, effect, ElementRef, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-perfil-form-component',
  imports: [JsonPipe, DatePipe],
  templateUrl: './perfil-form-component.html',
  styleUrl: './perfil-form-component.css',
})
export class PerfilFormComponent {
  isOpen = input.required<boolean>();
  item = input<any | null>(null);
  close = output<void>();

  dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog()?.nativeElement;
      console.log("Dialog: ", el);
      console.log("Open: ", this.isOpen());

      if (!el) return;
      this.isOpen() ? el.showModal() : el.close();

      const current = this.item();
      const open = this.isOpen();


      if (!open) return;

      /*       if (current) {
              console.log('Editando plantilla existente:', current);
              this.form.patchValue({
                concepto: current.concepto,
                dia_vencimiento: current.dia_vencimiento,
                anho: current.anho,
                mes: current.mes,
                notas: current.notas,
                estado: this.obtenerEstadoId(current.nombreEstado),
                activo: current.activo,
                monto_estimado: current.monto_estimado,
                categoria: this.obtenerCategoriaId(current.nombreCategoria),
                esFijo: current.esFijo
              });
            } else {
              this.form.reset({
                concepto: '',
                dia_vencimiento: 1,
                anho: this.anoActual,
                mes: this.mesActual,
                notas: '',
                estado: this.estadoDefault(),
                activo: true,
                monto_estimado: 0,
                categoria: this.categoriaDefault(),
                esFijo: true
              });
            } */
    })
  }

  onClose() {
    this.close.emit();
  }


}
