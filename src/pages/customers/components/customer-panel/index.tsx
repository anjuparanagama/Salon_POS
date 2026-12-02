import { useState, useEffect, type FormEvent } from "react";
import SidePanel from "../../../../components/side-panel";
import { Button } from "../../../../components/button";
import { Input } from "../../../../components/input";
import type { Customer, CustomerFormData, CustomerGender } from "../../../../interface/customer.types";
import { getSriLankanPhoneError, sanitizePhoneInput } from "../../../../helpers/phone.helper";

export type CustomerPanelProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CustomerFormData) => void;
  editingCustomer?: Customer | null;
  isLoading?: boolean;
};

const defaultInitialData: CustomerFormData = {
  name: "",
  phone: "",
  email: "",
  gender: "prefer_not_to_say",
};

export function CustomerPanel({
  isOpen,
  onClose,
  onSubmit,
  editingCustomer,
  isLoading = false,
}: CustomerPanelProps) {
  const [formData, setFormData] = useState<CustomerFormData>(defaultInitialData);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  useEffect(() => {
    setPhoneError(null);
    if (editingCustomer) {
      setFormData({
        name: editingCustomer.name,
        phone: editingCustomer.phone,
        email: editingCustomer.email || "",
        gender: editingCustomer.gender || "prefer_not_to_say",
      });
    } else {
      setFormData(defaultInitialData);
    }
  }, [editingCustomer, isOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    const phoneErr = getSriLankanPhoneError(formData.phone, true);
    if (phoneErr) {
      setPhoneError(phoneErr);
      return;
    }
    setPhoneError(null);
    onSubmit(formData);
  };

  const footer = (
    <div className="flex items-center justify-end gap-2.5">
      <Button
        type="button"
        onClick={onClose}
        disabled={isLoading}
        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer disabled:opacity-50"
      >
        Cancel
      </Button>
      <Button
        type="button"
        onClick={handleSubmit}
        disabled={isLoading || !formData.name.trim() || !formData.phone.trim()}
        className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-primary-dark cursor-pointer disabled:opacity-50"
      >
        {isLoading
          ? "Saving..."
          : editingCustomer
          ? "Save Changes"
          : "Create Customer"}
      </Button>
    </div>
  );

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={editingCustomer ? "Edit Customer Profile" : "Register New Customer"}
      description={
        editingCustomer
          ? "Update client name, contact number, email, and gender."
          : "Add a new customer to track visits, spends, and service history."
      }
      size="md"
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
        {/* Full Name */}
        <Input
          type="text"
          required
          label={<>Customer Name <span className="text-rose-500">*</span></>}
          labelClassName="block mb-0 font-medium text-slate-700"
          placeholder="e.g. Jessica Miller"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          className="rounded-lg border-slate-200 px-3 py-2 text-slate-900 focus:border-primary focus:ring-primary/20"
        />

        {/* Phone */}
        <Input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          required
          label={<>Number (Phone) <span className="text-rose-500">*</span></>}
          labelClassName="block mb-0 font-medium text-slate-700"
          placeholder="e.g. 0711415147 or 711415147"
          value={formData.phone}
          error={phoneError || undefined}
          onChange={(e) => {
            if (phoneError) setPhoneError(null);
            setFormData({ ...formData, phone: sanitizePhoneInput(e.target.value) });
          }}
          className="rounded-lg border-slate-200 px-3 py-2 text-slate-900 focus:border-primary focus:ring-primary/20"
        />

        {/* Email */}
        <Input
          type="email"
          label="Email Address"
          labelClassName="block mb-0 font-medium text-slate-700"
          placeholder="e.g. jessica.miller@example.com"
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          className="rounded-lg border-slate-200 px-3 py-2 text-slate-900 focus:border-primary focus:ring-primary/20"
        />

        {/* Gender */}
        <div>
          <label className="block mb-1 font-medium text-slate-700">Gender</label>
          <select
            value={formData.gender}
            onChange={(e) =>
              setFormData({
                ...formData,
                gender: e.target.value as CustomerGender,
              })
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
          >
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
          </select>
        </div>
      </form>
    </SidePanel>
  );
}

export default CustomerPanel;

