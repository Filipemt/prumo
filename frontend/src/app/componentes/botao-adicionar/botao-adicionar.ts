import { Component } from '@angular/core';
import { Icone } from '../icone/icone';

/** Componente "Botão adicionar" do design. */
@Component({
  selector: 'button[appBotaoAdicionar]',
  imports: [Icone],
  templateUrl: './botao-adicionar.html',
  styleUrl: './botao-adicionar.css',
})
export class BotaoAdicionar {}
