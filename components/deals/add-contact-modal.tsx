"use client";

import React, { useState, useRef, useEffect } from "react";
import { X, User, Building2, ChevronDown } from "lucide-react";

// Types
type EntityType = "PERSON" | "COMPANY";
type ContactType = "Client" | "Guarantor" | "Partner";

interface PersonFormData {
  firstName: string;
  lastName: string;
  phonePrefix: string;
  phone: string;
  email: string;
  type: ContactType;
}

interface CompanyFormData {
  entityName: string;
  phonePrefix: string;
  phoneArea: string;
  phone: string;
  email: string;
  type: ContactType;
}

interface AddContactModalProps {
  dealId: string;
  onClose: () => void;
  onSuccess: () => void;
  entityType: EntityType;
}

// Modal backdrop and container
function ModalContainer({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

// Input component
function FormInput({
  label,
  required,
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        className={`w-full rounded-md border px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-1 transition-all ${
          error
            ? "border-red-300 bg-red-50/50 focus:border-red-400 focus:ring-red-300"
            : "border-slate-200 bg-white focus:border-blue-500 focus:ring-blue-500"
        }`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

// Select component
function FormSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">
        {label}
      </label>
      <div className="relative">
        <select
          className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all appearance-none pr-8"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="text-slate-900">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
      </div>
    </div>
  );
}

// Person Form Modal
export function PersonModal({ dealId, onClose, onSuccess }: AddContactModalProps) {
  const [formData, setFormData] = useState<PersonFormData>({
    firstName: "",
    lastName: "",
    phonePrefix: "61",
    phone: "",
    email: "",
    type: "Client",
  });
  const [errors, setErrors] = useState<Partial<PersonFormData>>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const validate = (): boolean => {
    const newErrors: Partial<PersonFormData> = {};
    if (!formData.firstName.trim()) {
      newErrors.firstName = "First name is required";
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = "Surname is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setApiError(null);

    try {
      const res = await fetch(`/api/deals/${dealId}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: "PERSON",
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim(),
          phonePrefix: formData.phonePrefix.trim(),
          phone: formData.phone.trim() || undefined,
          email: formData.email.trim() || undefined,
          type: formData.type,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create contact");
      }

      onSuccess();
      onClose();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalContainer onClose={onClose}>
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
            <User className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">Add Person</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {apiError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {apiError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <FormInput
            label="First name"
            required
            placeholder="John"
            value={formData.firstName}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, firstName: e.target.value }))
            }
            error={errors.firstName}
          />
          <FormInput
            label="Surname"
            required
            placeholder="Smith"
            value={formData.lastName}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, lastName: e.target.value }))
            }
            error={errors.lastName}
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <FormInput
            label="Prefix"
            placeholder="61"
            value={formData.phonePrefix}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, phonePrefix: e.target.value }))
            }
          />
          <div className="col-span-2">
            <FormInput
              label="Mobile phone"
              placeholder="400 000 000"
              value={formData.phone}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, phone: e.target.value }))
              }
            />
          </div>
        </div>

        <FormInput
          label="Email"
          type="email"
          placeholder="john@example.com"
          value={formData.email}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, email: e.target.value }))
          }
        />

        <FormSelect
          label="Type"
          options={[
            { value: "Client", label: "Client" },
            { value: "Guarantor", label: "Guarantor" },
            { value: "Partner", label: "Partner" },
          ]}
          value={formData.type}
          onChange={(value) =>
            setFormData((prev) => ({ ...prev, type: value as ContactType }))
          }
        />

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? "Saving..." : "Save Contact"}
          </button>
        </div>
      </form>
    </ModalContainer>
  );
}

// Company Form Modal
export function CompanyModal({ dealId, onClose, onSuccess }: AddContactModalProps) {
  const [formData, setFormData] = useState<CompanyFormData>({
    entityName: "",
    phonePrefix: "61",
    phoneArea: "",
    phone: "",
    email: "",
    type: "Client",
  });
  const [errors, setErrors] = useState<Partial<CompanyFormData>>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const validate = (): boolean => {
    const newErrors: Partial<CompanyFormData> = {};
    if (!formData.entityName.trim()) {
      newErrors.entityName = "Entity name is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setApiError(null);

    try {
      const res = await fetch(`/api/deals/${dealId}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: "COMPANY",
          entityName: formData.entityName.trim(),
          phonePrefix: formData.phonePrefix.trim(),
          phoneArea: formData.phoneArea.trim() || undefined,
          phone: formData.phone.trim() || undefined,
          email: formData.email.trim() || undefined,
          type: formData.type,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create contact");
      }

      onSuccess();
      onClose();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalContainer onClose={onClose}>
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
            <Building2 className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">Add Company</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {apiError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {apiError}
          </div>
        )}

        <FormInput
          label="Entity name"
          required
          placeholder="Acme Corporation Pty Ltd"
          value={formData.entityName}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, entityName: e.target.value }))
          }
          error={errors.entityName}
        />

        <div className="grid grid-cols-4 gap-4">
          <FormInput
            label="Prefix"
            placeholder="61"
            value={formData.phonePrefix}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, phonePrefix: e.target.value }))
            }
          />
          <FormInput
            label="Area code"
            placeholder="02"
            value={formData.phoneArea}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, phoneArea: e.target.value }))
            }
          />
          <div className="col-span-2">
            <FormInput
              label="Phone"
              placeholder="9000 0000"
              value={formData.phone}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, phone: e.target.value }))
              }
            />
          </div>
        </div>

        <FormInput
          label="Email"
          type="email"
          placeholder="contact@company.com"
          value={formData.email}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, email: e.target.value }))
          }
        />

        <FormSelect
          label="Type"
          options={[
            { value: "Client", label: "Client" },
            { value: "Guarantor", label: "Guarantor" },
            { value: "Partner", label: "Partner" },
          ]}
          value={formData.type}
          onChange={(value) =>
            setFormData((prev) => ({ ...prev, type: value as ContactType }))
          }
        />

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? "Saving..." : "Save Contact"}
          </button>
        </div>
      </form>
    </ModalContainer>
  );
}

// Add Contact Button with Dropdown
export function AddContactButton({
  dealId,
  onContactAdded,
}: {
  dealId: string;
  onContactAdded: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalType, setModalType] = useState<EntityType | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (type: EntityType) => {
    setMenuOpen(false);
    setModalType(type);
  };

  const handleSuccess = () => {
    onContactAdded();
  };

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900 transition-colors"
        >
          <User className="h-4 w-4" />
          Add Contact
          <ChevronDown
            className={`h-4 w-4 transition-transform ${menuOpen ? "rotate-180" : ""}`}
          />
        </button>

        {menuOpen && (
          <div className="absolute right-0 mt-2 w-48 rounded-lg bg-white shadow-lg border border-slate-200 z-50 overflow-hidden">
            <button
              onClick={() => handleSelect("PERSON")}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <User className="h-4 w-4 text-blue-500" />
              Person
            </button>
            <button
              onClick={() => handleSelect("COMPANY")}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors border-t border-slate-100"
            >
              <Building2 className="h-4 w-4 text-purple-500" />
              Company
            </button>
          </div>
        )}
      </div>

      {modalType === "PERSON" && (
        <PersonModal
          dealId={dealId}
          entityType="PERSON"
          onClose={() => setModalType(null)}
          onSuccess={handleSuccess}
        />
      )}

      {modalType === "COMPANY" && (
        <CompanyModal
          dealId={dealId}
          entityType="COMPANY"
          onClose={() => setModalType(null)}
          onSuccess={handleSuccess}
        />
      )}
    </>
  );
}
