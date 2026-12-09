import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { LoginLayout, PreviewAccounts } from '../components/LoginLayout'
import { Button, Field } from '../components/ui'
import { useAuth } from '../contexts/AuthContext'
import { ApiError, PREVIEW_LOGINS } from '../services/api'

const schema = z.object({ email: z.email('Enter a valid KENNIX email'), password: z.string().min(1, 'Password is required') })
type FormData = z.infer<typeof schema>

export function LoginPage() {
  const { session, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema), defaultValues: { email: '', password: '' },
  })
  const preview = PREVIEW_LOGINS
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  if (session) return <Navigate to={from} replace/>
  const submit = async (data: FormData) => {
    setError('')
    try {
      await login(data.email, data.password)
      navigate(from, { replace: true })
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Sign-in failed. Try again.')
    }
  }
  return <LoginLayout portal="Finance" title="Finance sign-in" subtitle="For the KENNIX Finance team and the super admin." note="KENNIX internal system · Finance & Accounts">
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
      <Field label="Work email" error={errors.email?.message} required><input autoComplete="username" {...register('email')}/></Field>
      <Field label="Password" error={errors.password?.message} required><div className="relative"><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" className="pr-11" {...register('password')}/><button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></Field>
      {error && <div role="alert" className="login-error">{error}</div>}
      <Button className="login-submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : <>Sign in <ArrowRight size={16}/></>}</Button>
    </form>
    {preview && <PreviewAccounts label="Preview accounts" accounts={preview.accounts.map(account => ({
      key: account.key, name: account.name, detail: account.detail,
      choose: () => { setValue('email', account.email); setValue('password', preview.password); setError('') },
    }))} hint={<>Password: <strong>{preview.password}</strong></>}/>}
  </LoginLayout>
}
