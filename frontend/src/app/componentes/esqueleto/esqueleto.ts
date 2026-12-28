import { Component } from '@angular/core';

/** Componente "Esqueleto" do design. O tamanho varia por uso e é de quem o usa. */
@Component({
  selector: 'app-esqueleto',
  host: { 'aria-hidden': 'true' },
  templateUrl: './esqueleto.html',
  styleUrl: './esqueleto.css',
})
export class Esqueleto {}
