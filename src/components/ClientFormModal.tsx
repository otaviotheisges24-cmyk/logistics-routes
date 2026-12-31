import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  X,
  LocateFixed,
  Loader2,
  MapPin,
  Phone,
  FileText,
  User,
  CheckCircle2,
  Truck,
  Route,
  Briefcase,
  Camera,
  Trash2,
  ArrowLeftRight,
  Plus,
  Gift,
} from 'lucide-react';
import type { Client, ClientInput, ExchangeItem, UserRole } from '../types';
import {
  extractCoordsFromText,
  formatPhoneBR,
  getCurrentGpsPosition,
  reverseGeocode,
} from '../utils/maps';
import { compressImageFile, MAX_PHOTOS } from '../utils/photos';
import { getClientPhotos } from '../services/clientService';

interface ClientFormModalProps {
  isOpen: boolean;
  panelMode?: UserRole;
  defaultDriverName?: string;
  defaultSalespersonName?: string;
  editingClient: Client | null;
  driverSuggestions: string[];
  routeSuggestions: string[];
  salespersonSuggestions: string[];
  canManageRoutes?: boolean;
  canAddBonus?: boolean;
  onOpenManageRoutes: () => void;
  onOpenPhoto: (photos: string[], index: number, clientName: string) => void;
  onClose: () => void;
  onSave: (input: ClientInput, editingId?: string) => Promise<void>;
}

export function ClientFormModal({
  isOpen,
  panelMode = 'admin',
  defaultDriverName = '',
  defaultSalespersonName = '',
  editingClient,
  driverSuggestions,
  routeSuggestions,
  salespersonSuggestions,
  canManageRoutes = false,
  canAddBonus = false,
  onOpenManageRoutes,
  onOpenPhoto,
  onClose,
  onSave,
}: ClientFormModalProps) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [driver, setDriver] = useState('');
  const [route, setRoute] = useState('');
  const [salesperson, setSalesperson] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [exchanges, setExchanges] = useState<ExchangeItem[]>([]);
  const [exchangeProduct, setExchangeProduct] = useState('');
  const [exchangeQty, setExchangeQty] = useState('1');
  const [bonus, setBonus] = useState('');

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [photosFetching, setPhotosFetching] = useState(false);
  const [photosLoaded, setPhotosLoaded] = useState(true);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    if (editingClient) {
      setName(editingClient.name.toUpperCase());
      setLocation(editingClient.location);
      setLatitude(editingClient.latitude);
      setLongitude(editingClient.longitude);
      setPhone(editingClient.phone);
      setNotes(editingClient.notes);
      setDriver(editingClient.driver);
      setRoute(editingClient.route);
      setSalesperson(editingClient.salesperson);
      setExchanges(editingClient.exchanges ?? []);
      setBonus(editingClient.bonus ?? '');
      setPhotos([]);
      setPhotosLoaded(false);
      setPhotosFetching(true);

      getClientPhotos(editingClient.id)
        .then((loaded) => {
          if (!cancelled) {
            setPhotos(loaded.slice(0, MAX_PHOTOS));
            setPhotosLoaded(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPhotoError('Não foi possível carregar as fotos deste cliente.');
          }
        })
        .finally(() => {
          if (!cancelled) {
            setPhotosFetching(false);
          }
        });
    } else {
      setName('');
      setLocation('');
      setLatitude(null);
      setLongitude(null);
      setPhone('');
      setNotes('');
      setDriver(defaultDriverName);
      setRoute('');
      setSalesperson(defaultSalespersonName);
      setPhotos([]);
      setPhotosLoaded(true);
      setPhotosFetching(false);
      setExchanges([]);
      setBonus('');
    }
    setExchangeProduct('');
    setExchangeQty('1');
    setGpsError('');
    setPhotoError('');
    setSubmitError('');

    return () => {
      cancelled = true;
    };
  }, [isOpen, editingClient, defaultDriverName, defaultSalespersonName]);

  if (!isOpen) return null;

  async function handleCaptureGps() {
    setGpsError('');
    setGpsLoading(true);

    try {
      const coords = await getCurrentGpsPosition();
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);

      const address = await reverseGeocode(coords.latitude, coords.longitude);
      if (address) {
        setLocation(address);
      } else {
        setLocation(`${coords.latitude}, ${coords.longitude}`);
      }
    } catch (err) {
      setGpsError(
        err instanceof Error
          ? err.message
          : 'Não foi possível capturar o GPS.',
      );
    } finally {
      setGpsLoading(false);
    }
  }

  function handleLocationChange(value: string) {
    setLocation(value);
    const extracted = extractCoordsFromText(value);
    if (extracted) {
      setLatitude(extracted.latitude);
      setLongitude(extracted.longitude);
    }
  }

  async function handlePhotoFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setPhotoError(`Limite máximo de ${MAX_PHOTOS} fotos atingido.`);
      return;
    }

    setPhotoError('');
    setPhotoLoading(true);

    try {
      const selected = files.slice(0, remainingSlots);
      const compressed = await Promise.all(
        selected.map((file) => compressImageFile(file)),
      );
      setPhotos((prev) => [...prev, ...compressed].slice(0, MAX_PHOTOS));

      if (files.length > remainingSlots) {
        setPhotoError(
          `Apenas ${remainingSlots} foto(s) foram adicionadas (máximo de ${MAX_PHOTOS}).`,
        );
      }
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Erro ao processar foto.',
      );
    } finally {
      setPhotoLoading(false);
    }
  }

  function handleRemovePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPhotoError('');
  }

  function handleAddExchange() {
    const cleanProduct = exchangeProduct.trim().toUpperCase();
    if (!cleanProduct) return;
    const qty = Math.max(1, parseInt(exchangeQty, 10) || 1);
    const item: ExchangeItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : `ex-${Date.now()}`,
      product: cleanProduct,
      quantity: qty,
    };
    setExchanges((prev) => [...prev, item]);
    setExchangeProduct('');
    setExchangeQty('1');
  }

  function handleUpdateExchangeQty(id: string, delta: number) {
    setExchanges((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item,
      ),
    );
  }

  function handleRemoveExchange(id: string) {
    setExchanges((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError('');

    if (!name.trim()) {
      setSubmitError('Informe o nome do cliente.');
      return;
    }
    if (!location.trim()) {
      setSubmitError('Informe o endereço, link do Maps ou use o GPS.');
      return;
    }

    // Se o usuário digitou um produto de troca e clicou direto em Salvar, já inclui automaticamente
    const pendingProduct = exchangeProduct.trim().toUpperCase();
    const finalExchanges: ExchangeItem[] = pendingProduct
      ? [
          ...exchanges,
          {
            id: crypto.randomUUID ? crypto.randomUUID() : `ex-${Date.now()}`,
            product: pendingProduct,
            quantity: Math.max(1, parseInt(exchangeQty, 10) || 1),
          },
        ]
      : exchanges;

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim().toUpperCase(),
          location: location.trim(),
          latitude,
          longitude,
          phone: phone.trim(),
          notes: notes.trim(),
          driver: driver.trim(),
          route: route.trim(),
          salesperson: salesperson.trim(),
          photos: photosLoaded ? photos.slice(0, MAX_PHOTOS) : undefined,
          exchanges: finalExchanges,
          bonus: canAddBonus ? bonus.trim().toUpperCase() : (editingClient?.bonus ?? ''),
        },
        editingClient?.id,
      );
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Erro ao salvar cliente.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Topo do Modal */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 id="modal-title" className="text-lg font-bold text-slate-900">
            {editingClient
              ? 'Editar Cadastro'
              : panelMode === 'admin'
                ? 'Novo Cliente'
                : 'Nova Rota'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 -mr-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto"
        >
          {/* Nome */}
          <div>
            <label
              htmlFor="client-name"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Nome do cliente <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="client-name"
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value.toUpperCase())}
                placeholder="EX: MERCADO DO JOÃO"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base uppercase focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
              />
            </div>
          </div>

          {/* Localização + GPS */}
          <div className="space-y-2">
            <label
              htmlFor="client-location"
              className="block text-sm font-semibold text-slate-700"
            >
              Localização (endereço ou link do Google Maps){' '}
              <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <MapPin className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
              <textarea
                id="client-location"
                required
                rows={2}
                value={location}
                onChange={(e) => handleLocationChange(e.target.value)}
                placeholder="Cole o link do Google Maps ou digite o endereço completo"
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleCaptureGps}
              disabled={gpsLoading}
              className="w-full py-3 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
            >
              {gpsLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Buscando localização atual...</span>
                </>
              ) : (
                <>
                  <LocateFixed className="w-4 h-4 text-emerald-600" />
                  <span>Usar minha localização atual (GPS)</span>
                </>
              )}
            </button>

            {latitude !== null && longitude !== null && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3 py-2 text-xs text-emerald-800">
                <span className="flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  GPS salvo: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setLatitude(null);
                    setLongitude(null);
                  }}
                  className="text-emerald-700 underline hover:text-emerald-900 font-semibold cursor-pointer"
                >
                  Limpar
                </button>
              </div>
            )}

            {gpsError && (
              <p className="text-xs text-red-600 font-medium">{gpsError}</p>
            )}
          </div>

          {/* Motorista e Rota */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="client-driver"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Motorista{' '}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <div className="relative">
                <Truck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="client-driver"
                  value={driver}
                  onChange={(e) => setDriver(e.target.value)}
                  className="w-full pl-10 pr-8 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition appearance-none"
                >
                  <option value="">Selecionar motorista...</option>
                  {driver && !driverSuggestions.includes(driver) && (
                    <option value={driver}>{driver}</option>
                  )}
                  {driverSuggestions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="client-route"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Rota{' '}
                  <span className="text-slate-400 font-normal">(opcional)</span>
                </label>
                {canManageRoutes && (
                  <button
                    type="button"
                    onClick={onOpenManageRoutes}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    + Nova rota
                  </button>
                )}
              </div>
              <div className="relative">
                <Route className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="client-route"
                  value={route}
                  onChange={(e) => setRoute(e.target.value)}
                  className="w-full pl-10 pr-8 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition appearance-none"
                >
                  <option value="">Selecionar rota...</option>
                  {route && !routeSuggestions.includes(route) && (
                    <option value={route}>{route}</option>
                  )}
                  {routeSuggestions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Vendedor e Telefone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="client-salesperson"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Vendedor{' '}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="client-salesperson"
                  type="text"
                  list="salesperson-suggestions"
                  value={salesperson}
                  onChange={(e) => setSalesperson(e.target.value)}
                  placeholder="Ex: Marcos"
                  className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                />
                <datalist id="salesperson-suggestions">
                  {salespersonSuggestions.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label
                htmlFor="client-phone"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Telefone{' '}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="client-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                  placeholder="(11) 99999-9999"
                  className="w-full pl-10 pr-3 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Fotos (até 3) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-semibold text-slate-700">
                Fotos do local{' '}
                <span className="text-slate-400 font-normal">
                  (até {MAX_PHOTOS})
                </span>
              </label>
              <span className="text-xs font-semibold text-slate-500">
                {photos.length}/{MAX_PHOTOS}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoFilesChange}
              className="hidden"
            />

            {photosFetching ? (
              <div className="flex items-center justify-center gap-2 py-5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Carregando fotos do cliente...</span>
              </div>
            ) : (
              <>
                {photos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5">
                    {photos.map((photo, index) => (
                      <div
                        key={`${index}-${photo.slice(0, 24)}`}
                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPhoto(
                              photos,
                              index,
                              name.trim() || editingClient?.name || 'Cliente',
                            )
                          }
                          className="w-full h-full block cursor-pointer"
                          title="Toque para ampliar"
                        >
                          <img
                            src={photo}
                            alt={`Foto ${index + 1} do cliente`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(index)}
                          aria-label={`Remover foto ${index + 1}`}
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-slate-900/75 hover:bg-red-600 text-white flex items-center justify-center shadow cursor-pointer transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {photos.length < MAX_PHOTOS && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={photoLoading}
                    className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
                  >
                    {photoLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        <span>Processando foto...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4 text-blue-600" />
                        <span>
                          Anexar foto ({photos.length}/{MAX_PHOTOS})
                        </span>
                      </>
                    )}
                  </button>
                )}
              </>
            )}

            {photoError && (
              <p className="text-xs text-red-600 font-medium">{photoError}</p>
            )}
          </div>

          {/* Produtos de Troca (opcional) */}
          <div className="space-y-2 rounded-2xl border border-orange-200/80 bg-orange-50/40 p-3.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="exchange-product"
                className="text-sm font-semibold text-slate-800 flex items-center gap-1.5"
              >
                <ArrowLeftRight className="w-4 h-4 text-orange-600" />
                <span>
                  Produtos de troca{' '}
                  <span className="text-slate-400 font-normal">(opcional)</span>
                </span>
              </label>
              {exchanges.length > 0 && (
                <span className="text-xs font-bold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                  {exchanges.length}{' '}
                  {exchanges.length === 1 ? 'item' : 'itens'}
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                id="exchange-product"
                type="text"
                value={exchangeProduct}
                onChange={(e) => setExchangeProduct(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddExchange();
                  }
                }}
                placeholder="PRODUTO PARA TROCA..."
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <input
                type="number"
                min={1}
                inputMode="numeric"
                aria-label="Quantidade"
                value={exchangeQty}
                onChange={(e) => setExchangeQty(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddExchange();
                  }
                }}
                placeholder="Qtd"
                className="w-20 px-2.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm text-center font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                type="button"
                onClick={handleAddExchange}
                aria-label="Adicionar produto de troca"
                className="shrink-0 px-3 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm flex items-center justify-center cursor-pointer transition"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {exchanges.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {exchanges.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 bg-white rounded-xl border border-orange-200/70 px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-slate-800 truncate flex-1">
                      {item.product}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpdateExchangeQty(item.id, -1)}
                        className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="min-w-7 text-center font-bold text-orange-700 text-xs">
                        {item.quantity}x
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateExchangeQty(item.id, 1)}
                        className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveExchange(item.id)}
                        aria-label={`Remover ${item.product}`}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bonificação (somente se tiver permissão canAddBonus) */}
          {canAddBonus && (
            <div>
              <label
                htmlFor="client-bonus"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Bonificação{' '}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </label>
              <div className="relative">
                <Gift className="w-5 h-5 text-amber-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="client-bonus"
                  type="text"
                  value={bonus}
                  onChange={(e) => setBonus(e.target.value.toUpperCase())}
                  placeholder="EX: 1X FARDO CERVEJA, 2X REFRIGERANTE"
                  className="w-full pl-11 pr-4 py-3 rounded-xl border border-amber-200 bg-amber-50/50 text-slate-900 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
                />
              </div>
            </div>
          )}

          {/* Observação (opcional) */}
          <div>
            <label
              htmlFor="client-notes"
              className="block text-sm font-semibold text-slate-700 mb-1.5"
            >
              Observação{' '}
              <span className="text-slate-400 font-normal">(opcional)</span>
            </label>
            <div className="relative">
              <FileText className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
              <textarea
                id="client-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Portão azul nos fundos, horário de recebimento, ponto de referência..."
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition resize-none"
              />
            </div>
          </div>

          {submitError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700 font-medium">
              {submitError}
            </div>
          )}

          {/* Botões de Ação */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-semibold text-base hover:bg-slate-50 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || photoLoading}
              className="flex-[2] py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-md shadow-blue-600/20 disabled:opacity-60 transition cursor-pointer"
            >
              {saving
                ? 'Salvando...'
                : editingClient
                  ? 'Salvar alterações'
                  : panelMode === 'admin'
                    ? 'Cadastrar cliente'
                    : 'Cadastrar rota'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
