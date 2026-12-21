import { TestBed } from '@angular/core/testing';
import { LanguageSelectorComponent } from './language-selector.component';

describe('Language selector', () => {
  it('overrides the device preference and restores it in automatic mode', () => {
    spyOnProperty(navigator, 'languages').and.returnValue(['de', 'es-MX', 'en']);
    spyOn(Storage.prototype, 'getItem').and.returnValue(null);
    const save = spyOn(Storage.prototype, 'setItem');
    const clear = spyOn(Storage.prototype, 'removeItem');
    const fixture = TestBed.createComponent(LanguageSelectorComponent);
    fixture.detectChanges();
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    expect(select.value).toBe('auto');
    expect(document.documentElement.lang).toBe('es');
    select.value = 'en';
    select.dispatchEvent(new Event('change'));
    expect(save).toHaveBeenCalledWith('invfriend_lang', 'en');
    expect(document.documentElement.lang).toBe('en');
    select.value = 'auto';
    select.dispatchEvent(new Event('change'));
    expect(clear).toHaveBeenCalledWith('invfriend_lang');
    expect(document.documentElement.lang).toBe('es');
  });
});
