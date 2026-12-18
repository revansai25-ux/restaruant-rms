import { TestBed } from '@angular/core/testing';
import { StatusBadgeComponent } from './status-badge.component';

describe('StatusBadgeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusBadgeComponent],
    }).compileComponents();
  });

  it('formats underscore enum labels cleanly and applies variant class', () => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('value', 'CHECKED_IN');
    fixture.detectChanges();

    const badge: HTMLElement = fixture.nativeElement.querySelector('.badge');
    expect(badge.textContent?.trim()).toBe('CHECKED IN');
    expect(badge.classList.contains('warning')).toBe(true);
  });

  it('maps AVAILABLE to success variant and CANCELLED to danger variant', () => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);
    fixture.componentRef.setInput('value', 'AVAILABLE');
    fixture.detectChanges();
    expect(fixture.componentInstance.variantClass()).toBe('success');

    fixture.componentRef.setInput('value', 'CANCELLED');
    fixture.detectChanges();
    expect(fixture.componentInstance.variantClass()).toBe('danger');
  });
});
