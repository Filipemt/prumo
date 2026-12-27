import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sessao } from '@nucleo/sessao/sessao';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly sessao = inject(Sessao);
}
