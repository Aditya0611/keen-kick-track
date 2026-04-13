
-- 1. Add missing fields to leads table
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS contact_person_name text,
  ADD COLUMN IF NOT EXISTS contact_person_phone text,
  ADD COLUMN IF NOT EXISTS contact_person_email text,
  ADD COLUMN IF NOT EXISTS use_case_details text,
  ADD COLUMN IF NOT EXISTS last_discussion text,
  ADD COLUMN IF NOT EXISTS remarks text;

-- 2. Create companies table
CREATE TABLE public.companies (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  address text,
  industry text,
  website text,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can do everything with companies" ON public.companies FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Managers can manage all companies" ON public.companies FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'::app_role));
CREATE POLICY "Reps can view all companies" ON public.companies FOR SELECT TO authenticated USING (true);
CREATE POLICY "Reps can insert companies" ON public.companies FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "Reps can update own companies" ON public.companies FOR UPDATE TO authenticated USING (created_by = auth.uid());

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Create contacts table
CREATE TABLE public.contacts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  phone text,
  email text,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can do everything with contacts" ON public.contacts FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Managers can manage all contacts" ON public.contacts FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'::app_role));
CREATE POLICY "Reps can view all contacts" ON public.contacts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Reps can insert contacts" ON public.contacts FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid());
CREATE POLICY "Reps can update own contacts" ON public.contacts FOR UPDATE TO authenticated USING (created_by = auth.uid());

CREATE TRIGGER update_contacts_updated_at BEFORE UPDATE ON public.contacts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 4. Create deals table
CREATE TYPE public.deal_stage AS ENUM ('prospect', 'qualified', 'discovery', 'proposal', 'negotiation', 'commitment', 'closed');
CREATE TYPE public.deal_status AS ENUM ('open', 'won', 'lost');

CREATE TABLE public.deals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  value numeric DEFAULT 0,
  expected_closing_date date,
  stage deal_stage NOT NULL DEFAULT 'prospect',
  status deal_status NOT NULL DEFAULT 'open',
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  contact_id uuid REFERENCES public.contacts(id) ON DELETE SET NULL,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  assigned_to uuid,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can do everything with deals" ON public.deals FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Managers can manage all deals" ON public.deals FOR ALL TO authenticated USING (has_role(auth.uid(), 'manager'::app_role));
CREATE POLICY "Reps can view own deals" ON public.deals FOR SELECT TO authenticated USING (assigned_to = auth.uid());
CREATE POLICY "Reps can insert deals" ON public.deals FOR INSERT TO authenticated WITH CHECK ((assigned_to = auth.uid()) OR (created_by = auth.uid()));
CREATE POLICY "Reps can update own deals" ON public.deals FOR UPDATE TO authenticated USING (assigned_to = auth.uid());

CREATE TRIGGER update_deals_updated_at BEFORE UPDATE ON public.deals FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
