'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Upload, FileText, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Transaction, Business, Account } from '@/lib/types';
import { useFirebase } from '@/firebase/provider';
import { useUser } from '@/firebase/auth/use-user';
import { collection, writeBatch, doc, Timestamp, getDocs, query, where, runTransaction, serverTimestamp } from 'firebase/firestore';

export function BulkUploadCard() {
    const { toast } = useToast();
    const { user, isAdmin } = useUser();
    const { firestore } = useFirebase();
    const [parsedData, setParsedData] = useState<any[]>([]);
    const [fileName, setFileName] = useState<string>('');
    const [isImporting, setIsImporting] = useState(false);
    const [isLoadingBusinesses, setIsLoadingBusinesses] = useState(false);
    const [businesses, setBusinesses] = useState<Business[]>([]);

     useEffect(() => {
        if (!user?.uid || !firestore) return;

        const fetchBusinesses = async () => {
            setIsLoadingBusinesses(true);
            const businessesQuery = query(collection(firestore, `businesses`));
            const snapshot = await getDocs(businessesQuery);
            const fetchedBusinesses = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Business));
            setBusinesses(fetchedBusinesses);
            setIsLoadingBusinesses(false);
        };

        fetchBusinesses();
    }, [user, firestore]);

    const handleDownloadTemplate = async () => {
        const XLSX = (await import('xlsx'));
        const worksheet = XLSX.utils.json_to_sheet([
            {
                Fecha: '2024-01-15',
                Tipo: 'Ingreso',
                Negocio: 'Nombre del Negocio 1',
                Cuenta: 'Nombre de Cuenta Existente',
                Descripción: 'Venta del día',
                Monto: 1500.75,
            },
            {
                Fecha: '2024-01-16',
                Tipo: 'Egreso',
                Negocio: 'Nombre del Negocio 2',
                Cuenta: 'Otra Cuenta Existente',
                Descripción: 'Pago a proveedor de Suministros',
                Monto: 550.00,
            }
        ]);

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Movimientos');
        XLSX.writeFile(workbook, `Plantilla_Movimientos.xlsx`);
    };

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setFileName(file.name);
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const XLSX = (await import('xlsx'));
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array', cellDates: true, dateNF: 'yyyy-mm-dd' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json = XLSX.utils.sheet_to_json(worksheet) as any[];

                setParsedData(json);
                toast({
                    title: 'Archivo procesado',
                    description: `Se encontraron ${json.length} registros en "${file.name}".`,
                });
            } catch (error: any) {
                toast({
                    variant: 'destructive',
                    title: 'Error al leer el archivo',
                    description: error.message || 'Asegúrate de que sea un archivo Excel válido.',
                    duration: 9000,
                });
                setParsedData([]);
                setFileName('');
            } finally {
                //
            }
        };
        reader.readAsArrayBuffer(file);
        event.target.value = '';
    };

    const handleImport = async () => {
        if (!user || !firestore) {
            return toast({ variant: 'destructive', title: 'Error', description: 'Debes iniciar sesión.' });
        }
        if (parsedData.length === 0) {
            return toast({ variant: 'destructive', title: 'No hay datos', description: 'No hay registros para importar.' });
        }
        
        setIsImporting(true);

        try {
            const accountsSnapshot = await getDocs(collection(firestore, 'accounts'));
            const accountsMapByName = new Map(accountsSnapshot.docs.map(doc => [doc.data().name.toLowerCase().trim(), doc.id]));
            const businessesMapByName = new Map(businesses.map(b => [b.name.toLowerCase().trim(), b]));
            let errorCount = 0;

            for (const [index, record] of parsedData.entries()) {
                const rowIndex = index + 2;

                try {
                     const tipo = record.Tipo?.toString().toLowerCase().trim();
                     if (!tipo || (tipo !== 'ingreso' && tipo !== 'egreso')) {
                        toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El valor en la columna 'Tipo' debe ser 'Ingreso' o 'Egreso'.`});
                        errorCount++;
                        continue;
                     }
                     const tipoMovimiento = tipo === 'egreso' ? 'gasto' : 'ingreso';

                    const negocioNombre = record.Negocio?.toString().toLowerCase().trim();
                    if (!negocioNombre) {
                        toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El campo 'Negocio' no puede estar vacío.`});
                        errorCount++;
                        continue;
                    }
                    const business = businessesMapByName.get(negocioNombre);
                    if (!business) {
                        toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El negocio con nombre "${record.Negocio}" no fue encontrado.`});
                        errorCount++;
                        continue;
                    }

                    const monto = parseFloat(record.Monto);
                    if (isNaN(monto)) {
                         toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El 'Monto' no es un número válido.`});
                         errorCount++;
                         continue;
                    }
                    const montoAbsoluto = Math.abs(monto);


                    const cuentaNombre = record.Cuenta?.toString().toLowerCase().trim();
                    if (!cuentaNombre) {
                        toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El campo 'Cuenta' no puede estar vacío.`});
                        errorCount++;
                        continue;
                    }
                    
                    const cuentaId = accountsMapByName.get(cuentaNombre);
                    if (!cuentaId) {
                        toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `La cuenta con nombre "${record.Cuenta}" no fue encontrada.`});
                        errorCount++;
                        continue;
                    }
                    
                    const descripcion = record.Descripción || record.Descripcion;
                    if (!descripcion) {
                        toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El campo 'Descripción' no puede estar vacío.`});
                        errorCount++;
                        continue;
                    }
                    
                    let fecha;
                    if (record.Fecha instanceof Date) {
                        fecha = record.Fecha;
                    } else if (typeof record.Fecha === 'string') {
                        fecha = new Date(record.Fecha + 'T00:00:00');
                         if (isNaN(fecha.getTime())) {
                            toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El formato de 'Fecha' no es válido. Usa YYYY-MM-DD.`});
                            errorCount++;
                            continue;
                         }
                    } else {
                        toast({ variant: 'destructive', title: `Error en la Fila ${rowIndex}`, description: `El campo 'Fecha' no tiene un formato reconocible.`});
                        errorCount++;
                        continue;
                    }
                    

                    await runTransaction(firestore, async (transaction) => {
                        
                        const accountRef = doc(firestore, 'accounts', cuentaId);
                        const accountDoc = await transaction.get(accountRef);

                        if (!accountDoc.exists()) {
                            throw new Error(`La cuenta con ID "${cuentaId}" no fue encontrada durante la transacción.`);
                        }

                        const startingBalance = accountDoc.data().balance;
                        const amountToApply = tipoMovimiento === 'ingreso' ? montoAbsoluto : -montoAbsoluto;
                        const finalBalance = startingBalance + amountToApply;

                        const transactionRef = doc(collection(firestore, 'transactions'));
                        const folio = `TRN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

                        transaction.set(transactionRef, {
                            id: transactionRef.id,
                            folio,
                            userId: user.uid,
                            tipoMovimiento: tipoMovimiento,
                            fuenteTipo: 'negocio',
                            negocioId: business.id,
                            negocioNombre: business.name,
                            tipoOrigenDestino: 'cuenta',
                            cuentaId: cuentaId,
                            descripcion: descripcion,
                            emisorReceptor: record.EmisorReceptor || 'N/A',
                            categoriaNombre: record.Categoría || 'Varios',
                            monto: montoAbsoluto,
                            fecha: Timestamp.fromDate(fecha),
                            facturado: record.Facturado || false,
                            recurrente: false,
                            saldoAnterior: startingBalance,
                            saldoPosterior: finalBalance,
                            createdAt: serverTimestamp(),
                            updatedAt: serverTimestamp(),
                        });

                        transaction.update(accountRef, { balance: finalBalance });
                    });
                } catch (rowError: any) {
                    if (!toast.isActive(`error-row-${rowIndex}`)) {
                        toast({
                            id: `error-row-${rowIndex}`,
                            variant: 'destructive',
                            title: `Error en la Fila ${rowIndex}`,
                            description: rowError.message,
                            duration: 7000
                        });
                    }
                    errorCount++;
                }
            }

            const successCount = parsedData.length - errorCount;
            if (successCount > 0) {
                toast({
                    title: '¡Importación Finalizada!',
                    description: `${successCount} de ${parsedData.length} registros fueron importados exitosamente.`,
                });
            }
            if (errorCount === 0) {
                 setParsedData([]);
                 setFileName('');
            }

        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Error General en la Importación',
                description: error.message || 'No se pudieron importar los registros. Revisa la consola para más detalles.',
                duration: 9000,
            });
        } finally {
            setIsImporting(false);
        }
    };

    if (!isAdmin) return null;

    return (
        <Card className="w-full max-w-lg">
            <CardHeader className="text-center">
                <div className="mx-auto bg-primary/10 p-3 rounded-full">
                    <Upload className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="mt-2">
                    Carga Masiva de Registros
                </CardTitle>
                <CardDescription>
                    Importa movimientos para todos tus negocios desde un archivo Excel.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-6">
                 <div className="w-full max-w-sm flex flex-col items-center gap-4">
                     <Button onClick={handleDownloadTemplate} variant="secondary" className="w-full" disabled={isImporting}>
                        <Download className="mr-2 h-4 w-4" />
                        1. Descargar Plantilla
                    </Button>
                    
                    <div className="text-center w-full">
                        <input
                            type="file"
                            id="file-upload"
                            className="hidden"
                            accept=".xlsx, .xls"
                            onChange={handleFileUpload}
                            disabled={isImporting}
                        />
                        <Button type="button" variant="outline" className="w-full" onClick={() => document.getElementById('file-upload')?.click()} disabled={isImporting}>
                            <Upload className="mr-2 h-4 w-4" />
                            2. Subir Archivo
                        </Button>
                        {fileName && (
                            <div className="mt-2 text-sm text-foreground flex items-center justify-center gap-2">
                                <FileText className="h-4 w-4" />
                                <span>{fileName} ({parsedData.length} registros)</span>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
            {parsedData.length > 0 && (
                <CardFooter className="flex-col items-center justify-center gap-4">
                    <Button onClick={handleImport} className="w-full max-w-sm" disabled={isImporting}>
                        {isImporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        3. Importar {parsedData.length} Registros
                    </Button>
                </CardFooter>
            )}
        </Card>
    );
}
