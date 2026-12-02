'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Loader2,
  UserPlus,
  User,
  Phone,
  ShieldCheck,
  AlertTriangle,
  Check,
  Calendar,
  Stethoscope,
  Heart,
  Printer,
  Copy,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { CreatePatientInput, Gender, BloodType, Patient } from '../../../../types';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PHYSICIAN_PRESETS } from '@/lib/api';

interface PatientRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: CreatePatientInput) => Promise<{
    success: boolean;
    data?: Patient;
    portalCredentials?: { email: string; temporaryPassword: string };
    error?: string;
  }>;
}

const COMMON_ALLERGY_PRESETS = [
  'NKDA',
  'Penicillin',
  'Sulfa Drugs',
  'Latex',
  'Aspirin / NSAIDs',
  'Codeine',
];

export function PatientRegistrationModal({
  isOpen,
  onClose,
  onSubmit,
}: PatientRegistrationModalProps) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<Gender>('Female');
  const [bloodType, setBloodType] = useState<BloodType>('O+');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [physician, setPhysician] = useState(PHYSICIAN_PRESETS[0]?.name || 'Dr. Sarah Chen, MD');
  const [allergies, setAllergies] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [issuedCredentials, setIssuedCredentials] = useState<{
    patientName: string;
    mrn: string;
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<'email' | 'password' | null>(null);

  const resetForm = () => {
    setFirstName('');
    setLastName('');
    setDateOfBirth('');
    setGender('Female');
    setBloodType('O+');
    setPhoneNumber('');
    setEmail('');
    setNationalId('');
    setPhysician(PHYSICIAN_PRESETS[0]?.name || 'Dr. Sarah Chen, MD');
    setAllergies('');
    setEmergencyContact('');
    setErrorMessage(null);
    setIssuedCredentials(null);
    setCopiedField(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const toggleAllergyPreset = (preset: string) => {
    if (preset === 'NKDA') {
      setAllergies((prev) => (prev.includes('NKDA') ? '' : 'NKDA'));
      return;
    }

    const currentList = allergies
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && s !== 'NKDA');

    if (currentList.includes(preset)) {
      const next = currentList.filter((s) => s !== preset);
      setAllergies(next.join(', '));
    } else {
      const next = [...currentList, preset];
      setAllergies(next.join(', '));
    }
  };

  const isAllergySelected = (preset: string) => {
    if (preset === 'NKDA') {
      return allergies.trim().toLowerCase() === 'nkda';
    }
    return allergies
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .includes(preset.toLowerCase());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!firstName.trim() || !lastName.trim() || !dateOfBirth) {
      setErrorMessage('Legal First Name, Last Name, and Date of Birth are required.');
      return;
    }

    setLoading(true);
    try {
      const result = await onSubmit({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dateOfBirth,
        gender,
        bloodType,
        nationalId: nationalId.trim() || undefined,
        phoneNumber: phoneNumber.trim() || '(555) 000-0000',
        email: email.trim() || undefined,
        primaryPhysician: physician,
        knownAllergies: allergies.trim()
          ? allergies
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
        emergencyContactName: emergencyContact.trim() || undefined,
      });

      if (!result.success) {
        setErrorMessage(result.error || 'Failed to register patient in hospital registry.');
      } else if (result.portalCredentials && result.data) {
        setIssuedCredentials({
          patientName: result.data.fullName,
          mrn: result.data.mrn,
          email: result.portalCredentials.email,
          temporaryPassword: result.portalCredentials.temporaryPassword,
        });
      } else {
        handleClose();
      }
    } catch {
      setErrorMessage('Network error communicating with CareSync API.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-xl max-h-[92vh] overflow-y-auto p-6">
        {/* Header with Icon and Clinical Badge */}
        <DialogHeader className="pb-3 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/20 shadow-2xs flex-shrink-0">
              {issuedCredentials ? (
                <CheckCircle2 className="size-4.5 text-primary" />
              ) : (
                <UserPlus className="size-4.5 text-primary" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-semibold text-foreground">
                  {issuedCredentials ? 'Patient Registered' : 'Register Walk-In Patient'}
                </DialogTitle>
                <Badge variant="outline" className="text-[10px] font-mono text-primary bg-primary/10 border-primary/25">
                  {issuedCredentials ? 'Portal Access' : 'MPI Intake'}
                </Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {issuedCredentials
                  ? 'Provide these one-time credentials to the patient to sign in to their portal.'
                  : 'Record demographic profile and assign attending physician for outpatient admission.'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Validation Error Banner */}
        {errorMessage && (
          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-2.5 text-xs text-destructive">
            <AlertCircle className="size-4 text-destructive flex-shrink-0 mt-0.5" />
            <div className="leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {/* Form Body or Issued Portal Credentials Card */}
        {issuedCredentials ? (
          <div className="space-y-4 text-xs mt-1">
            {/* Group 1: Patient Summary */}
            <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                  <User className="size-3.5 text-muted-foreground" />
                  <span>Patient Record</span>
                </div>
                <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground border-border">
                  {issuedCredentials.mrn}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-[11px] text-muted-foreground block">Patient Name</span>
                  <span className="font-medium text-foreground text-sm">{issuedCredentials.patientName}</span>
                </div>
                <div>
                  <span className="text-[11px] text-muted-foreground block">Portal URL</span>
                  <span className="font-mono text-foreground text-sm">/login</span>
                </div>
              </div>
            </div>

            {/* Group 2: Login Credentials */}
            <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                  <KeyRound className="size-3.5 text-muted-foreground" />
                  <span>Portal Credentials</span>
                </div>
                <span className="text-[11px] text-muted-foreground">Shown once</span>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Login Email
                  </label>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
                    <span className="font-mono text-xs text-foreground truncate select-all">
                      {issuedCredentials.email}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(issuedCredentials.email);
                        setCopiedField('email');
                        setTimeout(() => setCopiedField(null), 2000);
                      }}
                      className="h-6 px-2 text-[11px] gap-1 shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      {copiedField === 'email' ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                      <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
                    </Button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                    Temporary Password
                  </label>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2">
                    <span className="font-mono font-semibold text-sm tracking-wider text-foreground select-all">
                      {issuedCredentials.temporaryPassword}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(issuedCredentials.temporaryPassword);
                        setCopiedField('password');
                        setTimeout(() => setCopiedField(null), 2000);
                      }}
                      className="h-6 px-2 text-[11px] gap-1 shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      {copiedField === 'password' ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3" />}
                      <span>{copiedField === 'password' ? 'Copied' : 'Copy'}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-muted-foreground px-0.5">
              <ShieldCheck className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                Print this slip or have the patient take a photo. This temporary password cannot be viewed again after closing.
              </span>
            </div>

            <DialogFooter className="pt-3 border-t border-border flex items-center justify-between sm:justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                className="h-8.5 text-xs gap-1.5 cursor-pointer"
              >
                <Printer className="size-3.5" />
                <span>Print Slip</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleClose}
                className="h-8.5 text-xs cursor-pointer shadow-xs"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs mt-1">
          {/* Group 1: Demographic Profile */}
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <User className="size-3.5 text-muted-foreground" />
                <span>Demographic & Identity</span>
              </div>
              <span className="text-[11px] text-muted-foreground">Legal records</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  First Name <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  required
                  placeholder="e.g. Eleanor"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Last Name <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  required
                  placeholder="e.g. Vance"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Date of Birth <span className="text-destructive">*</span>
                </label>
                <Input
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Sex at Birth <span className="text-destructive">*</span>
                </label>
                <Select value={gender} onValueChange={(val) => setGender(val as Gender)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select sex" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Other / Intersex">Other / Intersex</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Blood Group
                </label>
                <Select value={bloodType} onValueChange={(val) => setBloodType(val as BloodType)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select blood type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="O+">O Positive (O+)</SelectItem>
                      <SelectItem value="A+">A Positive (A+)</SelectItem>
                      <SelectItem value="B+">B Positive (B+)</SelectItem>
                      <SelectItem value="AB+">AB Positive (AB+)</SelectItem>
                      <SelectItem value="O-">O Negative (O-)</SelectItem>
                      <SelectItem value="A-">A Negative (A-)</SelectItem>
                      <SelectItem value="B-">B Negative (B-)</SelectItem>
                      <SelectItem value="AB-">AB Negative (AB-)</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Attending Clinician
                </label>
                <Select value={physician} onValueChange={setPhysician}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select physician" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {PHYSICIAN_PRESETS.map((doc) => (
                        <SelectItem key={doc.id} value={doc.name}>
                          {doc.name} ({doc.specialty})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Group 2: Contact & Verification */}
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <Phone className="size-3.5 text-muted-foreground" />
                <span>Contact & Verification</span>
              </div>
              <span className="text-[11px] text-muted-foreground">Emergency dispatch</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  Contact Phone
                </label>
                <Input
                  type="tel"
                  placeholder="(555) 349-8201"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  National ID / SSN
                </label>
                <Input
                  type="text"
                  placeholder="999-00-1234"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  className="font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Patient Email <span className="text-[11px] text-muted-foreground font-normal">(for Patient Portal login)</span>
              </label>
              <Input
                type="email"
                placeholder="e.g. eleanor.vance@email.com (leave blank to auto-generate)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Emergency Contact & Relation
              </label>
              <Input
                type="text"
                placeholder="e.g. Thomas Vance (Spouse) — (555) 349-8209"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
              />
            </div>
          </div>

          {/* Group 3: Clinical Alerts & Known Allergies */}
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                <AlertTriangle className="size-3.5 text-amber-500" />
                <span>Clinical Alerts & Known Allergies</span>
              </div>
              <span className="text-[11px] text-muted-foreground">Triage safety</span>
            </div>

            {/* Quick 1-Click Allergy Presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-muted-foreground mr-1">Quick Select:</span>
              {COMMON_ALLERGY_PRESETS.map((preset) => {
                const selected = isAllergySelected(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => toggleAllergyPreset(preset)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer border ${
                      selected
                        ? preset === 'NKDA'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                        : 'bg-background text-muted-foreground border-border hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    {selected && <Check className="size-3" />}
                    <span>{preset}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <Input
                type="text"
                placeholder="Enter or customize allergies (e.g. Penicillin, Sulfa)..."
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
              />
              <span className="text-[10px] text-muted-foreground mt-1 block">
                Select from quick presets or type specific allergens separated by commas.
              </span>
            </div>
          </div>

          {/* Footer */}
          <DialogFooter className="pt-3 border-t border-border flex items-center justify-between sm:justify-between">
            <span className="text-[11px] text-muted-foreground">
              Fields with <span className="text-destructive font-bold">*</span> are required for EHR index
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={handleClose}
                className="h-8.5 text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={loading}
                className="h-8.5 text-xs gap-1.5 cursor-pointer shadow-xs"
              >
                {loading && <Loader2 className="size-3.5 animate-spin" />}
                <span>Register Patient</span>
              </Button>
            </div>
          </DialogFooter>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
