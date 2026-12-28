import { Component } from '@angular/core';

/** O interruptor do design, sobre o próprio `input`. A área de toque é a de quem o envolve. */
@Component({
  selector: 'input[appInterruptor]',
  host: { type: 'checkbox', role: 'switch' },
  templateUrl: './interruptor.html',
  styleUrl: './interruptor.css',
})
export class Interruptor {}
