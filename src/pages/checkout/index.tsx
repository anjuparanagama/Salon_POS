import { ArrowLeft, RotateCcw, AlertCircle, ShoppingBag } from "lucide-react";
import { SplitViewSkeleton } from "../../components/skeleton";
import { CheckoutNotesCard } from "../../components/checkout-notes-card";
import Header from "../../components/header";
import { formatAppointmentId } from "../../helpers/format-id.helper";
import { ROUTES } from "../../routes/sidebar.routes";
import { useCheckout } from "../../hooks/checkout";
import {
  CheckoutSuccessView,
  CheckoutAppointmentModeCard,
  CheckoutCatalogExplorer,
  CheckoutCartTable,
  CheckoutCustomerCard,
  CheckoutBillingCard,
  CheckoutPaymentsCard,
} from "./components";
import { Button } from "../../components/button";

export function CheckoutPage() {
  const {
    navigate,
    isLoadingData,
    selectedAppointment,
    selectedOrder,
    bindAppointment,
    handleClearAppointment,
    recentAppointments,
    appointmentServices,
    includeApptServices,
    setIncludeApptServices,
    catalogTab,
    setCatalogTab,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    catalogProducts,
    catalogServices,
    filteredProducts,
    filteredServices,
    productCategories,
    additionalServices,
    setAdditionalServices,
    cartProducts,
    setCartProducts,
    handleAddServiceToCart,
    handleAddProductToCart,
    clientName,
    setClientName,
    clientPhone,
    setClientPhone,
    notes,
    setNotes,
    discountAmount,
    setDiscountAmount,
    payments,
    setPayments,
    subtotal,
    grandTotal,
    totalPaid,
    balanceDue,
    changeDue,
    handlePayFull,
    isSubmitting,
    errorMsg,
    setErrorMsg,
    completedInvoice,
    isReceiptModalOpen,
    setIsReceiptModalOpen,
    handleCompleteCheckout,
    handleStartNewSale,
    waPhone,
    setWaPhone,
    copiedMessage,
    waNotice,
    handleOpenWhatsAppWeb,
    handleCopyReceiptText,
  } = useCheckout();

  return (
    <div className="flex flex-col gap-6 text-slate-900 pb-12">
      {/* 1. TOP HEADER SECTION */}
      <Header
        title="Salon POS Checkout"
        description={
          selectedAppointment
            ? `Billing & Completing Appointment ${formatAppointmentId(selectedAppointment)}`
            : selectedOrder
              ? `Checking out Web Order #${selectedOrder.order_number} · ${selectedOrder.customer_name}`
              : "Cashier Terminal for walk-in retail sales and salon services"
        }
        isLoading={isLoadingData}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={() => navigate(selectedOrder ? ROUTES.ORDERS : ROUTES.APPOINTMENTS)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              <span>{selectedOrder ? "Web Orders" : "Appointments"}</span>
            </Button>
            <Button
              type="button"
              onClick={handleStartNewSale}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset POS</span>
            </Button>
          </div>
        }
      />

      {/* 2. SKELETON LOADING OR SUCCESS RECEIPT VIEW */}
      {isLoadingData && !completedInvoice ? (
        <SplitViewSkeleton />
      ) : completedInvoice ? (
        <CheckoutSuccessView
          completedInvoice={completedInvoice}
          isReceiptModalOpen={isReceiptModalOpen}
          setIsReceiptModalOpen={setIsReceiptModalOpen}
          waPhone={waPhone}
          setWaPhone={setWaPhone}
          copiedMessage={copiedMessage}
          waNotice={waNotice}
          handleOpenWhatsAppWeb={handleOpenWhatsAppWeb}
          handleCopyReceiptText={handleCopyReceiptText}
          handleStartNewSale={handleStartNewSale}
          clientName={clientName}
          clientPhone={clientPhone}
          payments={payments}
        />
      ) : (
        /* 3. FULL PAGE POS CASHIER WORKSPACE (2 COLUMNS) */
        <div className="flex flex-col gap-5">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-medium text-rose-700 shadow-2xs">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT / CENTER PANEL: CATALOG & CART ITEMS (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col gap-5 min-w-0">
              {selectedOrder ? (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <ShoppingBag className="size-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-primary">
                        Web Order Pickup · #{selectedOrder.order_number}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        {selectedOrder.customer_name} · {selectedOrder.items_count}{" "}
                        {selectedOrder.items_count === 1 ? "item" : "items"} loaded into cart
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={handleClearAppointment}
                    className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
                  >
                    Switch to Walk-in Sale
                  </Button>
                </div>
              ) : (
                <CheckoutAppointmentModeCard
                  selectedAppointment={selectedAppointment}
                  recentAppointments={recentAppointments}
                  bindAppointment={bindAppointment}
                  handleClearAppointment={handleClearAppointment}
                  includeApptServices={includeApptServices}
                  setIncludeApptServices={setIncludeApptServices}
                  appointmentServices={appointmentServices}
                />
              )}

              <CheckoutCatalogExplorer
                catalogTab={catalogTab}
                setCatalogTab={setCatalogTab}
                catalogProducts={catalogProducts}
                catalogServices={catalogServices}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                selectedCategory={selectedCategory}
                setSelectedCategory={setSelectedCategory}
                productCategories={productCategories}
                filteredProducts={filteredProducts}
                filteredServices={filteredServices}
                cartProducts={cartProducts}
                additionalServices={additionalServices}
                handleAddProductToCart={handleAddProductToCart}
                handleAddServiceToCart={handleAddServiceToCart}
              />

              <CheckoutCartTable
                additionalServices={additionalServices}
                setAdditionalServices={setAdditionalServices}
                cartProducts={cartProducts}
                setCartProducts={setCartProducts}
                includeApptServices={includeApptServices}
                selectedAppointment={selectedAppointment}
                appointmentServices={appointmentServices}
                setErrorMsg={setErrorMsg}
              />
            </div>

            {/* RIGHT PANEL: BILLING SUMMARY, CUSTOMER & PAYMENTS (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col gap-5 min-w-0">
              <CheckoutCustomerCard
                clientName={clientName}
                setClientName={setClientName}
                clientPhone={clientPhone}
                setClientPhone={setClientPhone}
                setWaPhone={setWaPhone}
              />

              <CheckoutNotesCard notes={notes} onChange={setNotes} />

              <CheckoutBillingCard
                subtotal={subtotal}
                discountAmount={discountAmount}
                setDiscountAmount={setDiscountAmount}
                grandTotal={grandTotal}
              />

              <CheckoutPaymentsCard
                payments={payments}
                setPayments={setPayments}
                handlePayFull={handlePayFull}
                totalPaid={totalPaid}
                balanceDue={balanceDue}
                changeDue={changeDue}
                grandTotal={grandTotal}
                subtotal={subtotal}
                isSubmitting={isSubmitting}
                handleCompleteCheckout={handleCompleteCheckout}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CheckoutPage;
