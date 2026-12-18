import { FormControl, FormGroup } from '@angular/forms';
import { endAfterStartValidator, notPastDateValidator } from './form-validators';

describe('Form Validators', () => {
  it('flags past dates and allows future dates', () => {
    const pastControl = new FormControl('2020-01-01', [notPastDateValidator()]);
    expect(pastControl.hasError('pastDate')).toBe(true);

    const futureControl = new FormControl('2099-12-31', [notPastDateValidator()]);
    expect(futureControl.valid).toBe(true);
  });

  it('requires endTime to be strictly after startTime', () => {
    const group = new FormGroup(
      {
        startTime: new FormControl('19:30'),
        endTime: new FormControl('19:00'),
      },
      { validators: [endAfterStartValidator()] }
    );
    expect(group.hasError('endBeforeStart')).toBe(true);

    group.controls.endTime.setValue('21:00');
    expect(group.valid).toBe(true);
  });
});
