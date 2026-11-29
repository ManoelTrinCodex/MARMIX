"use client";

import { useState, useEffect, useRef } from "react";
import { useCompany } from "@/modules/company/hooks/useCompany";
import { Button } from "@/components/ui/Button";
import { Title } from "@/components/ui/Title";
import { Paragraph } from "@/components/ui/Paragraph";
import { CompanyCard } from "@/modules/company/components/CompanyCard";
import { CompanyForm } from "@/modules/company/components/CompanyForm";
import { FiShield, FiEdit3 } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { discardTemporaryCompanyImage } from "@/modules/company/services/companyApiService";
import { DotLoader } from "@/components/ui/Loadings/DotLoader";

function createFormData(company = null) {
  return {
    name: company?.name || "",
    trade_name: company?.trade_name || "",
    cnpj: company?.cnpj || "",
    email: company?.email || "",
    phone: company?.phone || "",
    website: company?.website || "",
    logo_path: company?.logo_path || null,
    logo_url: company?.logo_url || "",
    address: company?.address || "",
    zip_code: company?.zip_code || "",
    city: company?.city || "",
    state: company?.state || "",
    instagram: company?.instagram || "",
    facebook: company?.facebook || "",
  };
}

export default function CompanySettingsPage() {
  const { company, adminId, isLoading, isSaving, fetchCompany, updateCompany } =
    useCompany();

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(() => createFormData());
  const [loadError, setLoadError] = useState("");
  const currentLogoPath = useRef(null);
  const savedLogoPath = useRef(null);

  useEffect(() => {
    let active = true;
    fetchCompany()
      .then((data) => {
        if (!active) return;
        if (data.company) {
          setFormData(createFormData(data.company));
          currentLogoPath.current = data.company.logo_path || null;
          savedLogoPath.current = data.company.logo_path || null;
        } else {
          setFormData(createFormData());
          setIsEditing(true);
        }
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(error.message);
        toast.error(error.message);
      });

    return () => {
      active = false;
    };
  }, [fetchCompany]);

  const handleRetry = async () => {
    setLoadError("");
    try {
      const data = await fetchCompany();
      if (data.company) {
        setFormData(createFormData(data.company));
        currentLogoPath.current = data.company.logo_path || null;
        savedLogoPath.current = data.company.logo_path || null;
      } else {
        setFormData(createFormData());
        setIsEditing(true);
      }
    } catch (error) {
      setLoadError(error.message);
      toast.error(error.message);
    }
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLogoChange = async (url, imagePath) => {
    const nextPath = imagePath || null;
    const previousPath = currentLogoPath.current;
    currentLogoPath.current = nextPath;
    setFormData((prev) => ({
      ...prev,
      logo_url: url || "",
      logo_path: nextPath,
    }));

    if (
      previousPath &&
      previousPath !== savedLogoPath.current &&
      previousPath !== nextPath
    ) {
      try {
        await discardTemporaryCompanyImage(previousPath);
      } catch (error) {
        console.error(
          "Não foi possível limpar o logo temporário da empresa.",
          error,
        );
        toast.error("O logo anterior não pôde ser removido do armazenamento.");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const result = await updateCompany(formData);

    if (result.success) {
      toast.success("Dados da empresa salvos com sucesso!");
      for (const warning of result.warnings || []) toast.error(warning);
      setFormData(createFormData(result.company));
      currentLogoPath.current = result.company.logo_path || null;
      savedLogoPath.current = result.company.logo_path || null;
      setIsEditing(false);
    } else {
      toast.error(result.error || "Por favor, corrija os erros no formulário.");
    }
  };

  const handleCancel = async () => {
    if (!company) {
      toast.error("Cadastre os dados da empresa para continuar.");
      return;
    }

    const pendingLogoPath = currentLogoPath.current;
    if (pendingLogoPath && pendingLogoPath !== savedLogoPath.current) {
      try {
        await discardTemporaryCompanyImage(pendingLogoPath);
      } catch (error) {
        console.error(
          "Não foi possível limpar o logo temporário da empresa.",
          error,
        );
        toast.error(
          "Não foi possível remover o logo temporário. Tente novamente.",
        );
        return;
      }
    }

    setFormData(createFormData(company));
    currentLogoPath.current = company.logo_path || null;
    setIsEditing(false);
  };

  return (
      <div className="space-y-6 pt-2">
        {isLoading && (
          <div className="flex-1 min-h-[600px] flex items-center justify-center">
            <DotLoader />
          </div>
        )}

        {loadError && !company && (
          <div className="flex-1 min-h-[600px] flex flex-col items-center justify-center gap-4">
            <p
              role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 text-center"
            >
              {loadError}
            </p>
            <Button type="button" onClick={handleRetry} className="w-auto">
              Tentar novamente
            </Button>
          </div>
              )}

              {!isLoading && !(loadError && !company) && (
          <>
            {/* CABEÇALHO */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 px-2">
              <div>
                <Title
                  H={2}
                  text={
                    <span className="flex items-center gap-2">
                      <FiShield className="w-4 h-4 text-[#2c4c70]" />
                      Dados da empresa
                    </span>
                  }
                  className="text-base font-extrabold text-gray-900 tracking-tight"
                />
                <Paragraph
                  text="Gerencie as informações de identificação e contato da sua empresa."
                  className="text-xs font-semibold text-gray-400 mt-0.5"
                />
              </div>

              {!isEditing && company && (
                <Button
                  onClick={() => {
                    setFormData(createFormData(company));
                    currentLogoPath.current = company.logo_path || null;
                    savedLogoPath.current = company.logo_path || null;
                    setIsEditing(true);
                  }}
                  variant="outline"
                  title="Editar Dados"
                  className="w-10! h-10! p-0 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 rounded-xl shadow-xs cursor-pointer flex items-center justify-center self-start sm:self-auto transition-all"
                >
                  <FiEdit3 className="w-4 h-4 text-gray-600" />
                </Button>
              )}
            </div>

            {/* CONTEÚDO PRINCIPAL */}
            <div className="transition-all duration-300 ease-in-out">
              {!isEditing && company ? (
                <div className="animate-in fade-in zoom-in-95 duration-300">
                  <CompanyCard company={company} />
                </div>
              ) : (
                <div className="animate-in fade-in zoom-in-95 duration-300">
                  <CompanyForm
                    company={formData}
                    adminId={adminId}
                    onChange={handleChange}
                    onLogoChange={handleLogoChange}
                    onSubmit={handleSubmit}
                    onCancel={company ? handleCancel : undefined}
                    saving={isSaving}
                  />
                </div>
              )}
          </div>
          </>
              )}
    </div>
  );
}
