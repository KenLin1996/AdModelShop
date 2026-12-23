import { Component, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PASSWORD_PATTERN } from '../../core/auth/password-policy';
import { safeReturnUrl } from '../../core/auth/return-url';
import { toLoginErrorMessage } from './login-error-message';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** 由路由的 query string 自動帶入（withComponentInputBinding） */
  readonly returnUrl = input<string>();
  readonly reason = input<string>();

  // nonNullable：重設表單時回到空字串而不是 null，型別是 string 而不是 string | null
  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(PASSWORD_PATTERN)],
    }),
  });

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected submit(): void {
    // 送出中再按一次不會重複送出（按鈕也已 disabled，這裡是第二道保險，例如連按 Enter）
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.auth
      .login(this.form.getRawValue())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl(safeReturnUrl(this.returnUrl())),
        error: (error: unknown) => {
          this.errorMessage.set(toLoginErrorMessage(error));
          this.form.controls.password.reset();
        },
      });
  }

  protected showError(control: FormControl<string>): boolean {
    return control.invalid && control.touched;
  }
}
