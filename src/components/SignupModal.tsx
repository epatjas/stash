import { useState, useRef } from 'react'
import { Camera } from 'lucide-react'
import { useAuthContext } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

interface SignupModalProps {
  onClose: () => void
  onComplete: () => void
}

type Step = 'phone' | 'verify' | 'profile'

export default function SignupModal({ onClose, onComplete }: SignupModalProps) {
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [expectedCode, setExpectedCode] = useState('')
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const { signUp } = useAuthContext()

  const handleSendCode = async () => {
    if (!phone.trim()) return
    setLoading(true)
    setError(null)

    // Generate a random 4-digit code
    const code = Math.floor(1000 + Math.random() * 9000).toString()
    setExpectedCode(code)

    // In production, you would send this via SMS (Twilio, etc.)
    // For demo, we'll show it in an alert
    console.log('Verification code:', code)
    alert(`Your verification code is: ${code}\n\n(In production, this would be sent via SMS)`)

    setLoading(false)
    setStep('verify')
  }

  const handleVerifyCode = () => {
    if (verificationCode !== expectedCode) {
      setError('Invalid verification code')
      return
    }
    setError(null)
    setStep('profile')
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setAvatarFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarFile) return null

    const fileExt = avatarFile.name.split('.').pop()
    const fileName = `${Date.now()}.${fileExt}`
    const filePath = `avatars/${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, avatarFile)

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return null
    }

    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !address.trim() || !agreed || !avatarFile) return

    setLoading(true)
    setError(null)

    try {
      const avatarUrl = await uploadAvatar()
      await signUp(phone.trim(), name.trim(), address.trim(), avatarUrl || undefined)
      onComplete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register')
    } finally {
      setLoading(false)
    }
  }

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <div className="modal-overlay" onClick={handleBackdropClick}>
      <div className="modal-content">
        {step === 'phone' && (
          <>
            <div className="modal-icon">📱</div>
            <h2 style={{ textAlign: 'center', marginBottom: '8px', fontFamily: "'Libre Baskerville', Georgia, serif", fontWeight: '400' }}>
              Verify your number
            </h2>
            <p style={{ textAlign: 'center', color: '#666', marginBottom: '24px', fontSize: '14px' }}>
              We'll send you a code to verify it's really you
            </p>

            <input
              type="tel"
              className="form-input"
              placeholder="Your phone number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoFocus
            />

            {error && (
              <p style={{ color: 'red', marginBottom: '16px', fontSize: '14px' }}>
                {error}
              </p>
            )}

            <button
              type="button"
              className="register-button"
              onClick={handleSendCode}
              disabled={!phone.trim() || loading}
              style={{ marginTop: '16px' }}
            >
              {loading ? 'Sending...' : 'Send code'}
            </button>
          </>
        )}

        {step === 'verify' && (
          <>
            <div className="modal-icon">🔐</div>
            <h2 style={{ textAlign: 'center', marginBottom: '8px', fontFamily: "'Libre Baskerville', Georgia, serif", fontWeight: '400' }}>
              Enter the code
            </h2>
            <p style={{ textAlign: 'center', color: '#666', marginBottom: '24px', fontSize: '14px' }}>
              We sent a 4-digit code to {phone}
            </p>

            <input
              type="text"
              className="form-input"
              placeholder="Enter 4-digit code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
              style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '24px' }}
              autoFocus
            />

            {error && (
              <p style={{ color: 'red', marginBottom: '16px', fontSize: '14px', textAlign: 'center' }}>
                {error}
              </p>
            )}

            <button
              type="button"
              className="register-button"
              onClick={handleVerifyCode}
              disabled={verificationCode.length !== 4}
              style={{ marginTop: '16px' }}
            >
              Verify
            </button>

            <button
              type="button"
              onClick={() => setStep('phone')}
              style={{
                marginTop: '12px',
                background: 'none',
                border: 'none',
                color: '#666',
                fontSize: '14px',
                cursor: 'pointer',
                width: '100%'
              }}
            >
              Change number
            </button>
          </>
        )}

        {step === 'profile' && (
          <form onSubmit={handleSubmit}>
            <h2 style={{ textAlign: 'center', marginBottom: '24px', fontFamily: "'Libre Baskerville', Georgia, serif", fontWeight: '400' }}>
              Complete your profile
            </h2>

            {/* Avatar upload */}
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                background: avatarPreview ? `url(${avatarPreview}) center/cover` : '#f0e6f6',
                margin: '0 auto 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                border: avatarFile ? '3px solid #4ade80' : '3px dashed #ccc'
              }}
            >
              {!avatarPreview && <Camera size={32} color="#888" />}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: 'none' }}
            />
            <p style={{ textAlign: 'center', color: '#666', marginBottom: '24px', fontSize: '13px' }}>
              {avatarFile ? 'Tap to change photo' : 'Add a photo of yourself'}
            </p>

            <input
              type="text"
              className="form-input"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <input
              type="text"
              className="form-input"
              placeholder="Your address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            <div className="checkbox-container">
              <input
                type="checkbox"
                id="agree"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <label htmlFor="agree" className="checkbox-label">
                I confirm I'm not an <a href="#" onClick={(e) => e.preventDefault()}>asshole</a>
                <br />
                <span style={{ color: '#666' }}>
                  You break it you replace it, disputes handled by being adults about it
                </span>
              </label>
            </div>

            {error && (
              <p style={{ color: 'red', marginBottom: '16px', fontSize: '14px' }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              className="register-button"
              disabled={!name.trim() || !address.trim() || !agreed || !avatarFile || loading}
            >
              {loading ? 'Registering...' : 'Register'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
