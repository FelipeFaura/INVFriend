import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslationService } from '../../../application/services/translation.service';
import { TranslatePipe } from '../../pipes/translate.pipe';

@Component({
  selector: 'app-language-selector',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <select class="lang-selector" [value]="translationService.preference"
      [attr.aria-label]="'langSelectorLabel' | translate"
      (change)="translationService.setLanguage($any($event.target).value)">
      <option value="auto">{{ translationService.currentLang === 'es' ? 'Automático' : 'Automatic' }}</option>
      <option value="es">Español</option>
      <option value="en">English</option>
    </select>
  `,
  styles: [`
    select { min-height:44px; padding: 0 8px; border:1px solid #d5d9ee; border-radius:14px; color:#373474; background:white; }
  `],
})
export class LanguageSelectorComponent {
  constructor(readonly translationService: TranslationService) {}
}
