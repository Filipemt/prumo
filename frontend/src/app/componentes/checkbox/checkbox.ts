import { Component } from '@angular/core';

/**
 * Componente "Checkbox" do design, sobre o próprio `input`. O "Estado" é o `checked`. O desenho tem
 * 20 px; a área de toque é a de quem o envolve.
 */
@Component({
  selector: 'input[appCheckbox]',
  host: { type: 'checkbox' },
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.css',
})
export class Checkbox {}
