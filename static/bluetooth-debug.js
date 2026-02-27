/**
 * Bluetooth Debug ve Troubleshooting Araçları
 * Twinner Web Bluetooth Test
 */

class BluetoothDebugger {
    constructor() {
        this.logs = [];
        this.devices = [];
        this.connectedDevice = null;
        this.connectedCharacteristic = null;
    }

    /**
     * Detaylı log sistemi
     */
    log(message, type = 'info', data = null) {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            message,
            type,
            data,
            userAgent: navigator.userAgent,
            url: window.location.href
        };
        
        this.logs.push(logEntry);
        console.log(`[${timestamp}] [${type.toUpperCase()}] ${message}`, data || '');
        
        // UI'da göster
        this.displayLog(logEntry);
    }

    displayLog(logEntry) {
        const logContainer = document.getElementById('debugLogs');
        if (!logContainer) return;

        const logElement = document.createElement('div');
        logElement.className = `log-entry ${logEntry.type}`;
        logElement.innerHTML = `
            <span class="timestamp">${new Date(logEntry.timestamp).toLocaleTimeString()}</span>
            <span class="type">[${logEntry.type.toUpperCase()}]</span>
            <span class="message">${logEntry.message}</span>
            ${logEntry.data ? `<pre class="data">${JSON.stringify(logEntry.data, null, 2)}</pre>` : ''}
        `;
        
        logContainer.appendChild(logElement);
        logContainer.scrollTop = logContainer.scrollHeight;
    }

    /**
     * Sistem bilgilerini topla
     */
    collectSystemInfo() {
        const info = {
            userAgent: navigator.userAgent,
            platform: navigator.platform,
            language: navigator.language,
            cookieEnabled: navigator.cookieEnabled,
            onLine: navigator.onLine,
            secureContext: window.isSecureContext,
            protocol: window.location.protocol,
            host: window.location.host,
            bluetoothSupported: !!navigator.bluetooth,
            bluetoothMethods: navigator.bluetooth ? Object.getOwnPropertyNames(navigator.bluetooth) : [],
            screen: {
                width: screen.width,
                height: screen.height,
                colorDepth: screen.colorDepth
            },
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight
            },
            timestamp: new Date().toISOString()
        };

        this.log('Sistem bilgileri toplandı', 'info', info);
        return info;
    }

    /**
     * Bluetooth API detaylı analizi
     */
    analyzeBluetoothAPI() {
        if (!navigator.bluetooth) {
            this.log('Bluetooth API mevcut değil', 'error');
            return null;
        }

        const analysis = {
            available: true,
            methods: Object.getOwnPropertyNames(navigator.bluetooth),
            prototype: Object.getOwnPropertyNames(Object.getPrototypeOf(navigator.bluetooth)),
            requestDevice: typeof navigator.bluetooth.requestDevice,
            getAvailability: typeof navigator.bluetooth.getAvailability,
            addEventListener: typeof navigator.bluetooth.addEventListener,
            removeEventListener: typeof navigator.bluetooth.removeEventListener
        };

        this.log('Bluetooth API analizi tamamlandı', 'info', analysis);
        return analysis;
    }

    /**
     * Cihaz keşfi detaylı testi
     */
    async discoverDevices(options = {}) {
        this.log('Cihaz keşfi başlatılıyor...', 'info', options);
        
        try {
            const device = await navigator.bluetooth.requestDevice({
                acceptAllDevices: options.acceptAllDevices !== false,
                optionalServices: options.optionalServices || ['0000ffe0-0000-1000-8000-00805f9b34fb'],
                filters: options.filters || []
            });

            const deviceInfo = {
                id: device.id,
                name: device.name,
                gatt: {
                    connected: device.gatt.connected,
                    device: device.gatt.device ? device.gatt.device.id : null
                },
                uuids: device.uuids || []
            };

            this.devices.push(deviceInfo);
            this.log('Cihaz bulundu', 'success', deviceInfo);
            
            return device;
        } catch (error) {
            this.log('Cihaz keşfi hatası', 'error', {
                name: error.name,
                message: error.message,
                stack: error.stack
            });
            throw error;
        }
    }

    /**
     * GATT servisleri analizi
     */
    async analyzeGATTServices(device) {
        if (!device || !device.gatt.connected) {
            this.log('Cihaz bağlı değil, GATT analizi yapılamıyor', 'warning');
            return null;
        }

        try {
            const server = device.gatt;
            const services = await server.getPrimaryServices();
            
            const serviceAnalysis = [];
            
            for (const service of services) {
                const serviceInfo = {
                    uuid: service.uuid,
                    isPrimary: service.isPrimary,
                    device: service.device.id
                };

                try {
                    const characteristics = await service.getCharacteristics();
                    serviceInfo.characteristics = characteristics.map(char => ({
                        uuid: char.uuid,
                        properties: {
                            broadcast: char.properties.broadcast,
                            read: char.properties.read,
                            writeWithoutResponse: char.properties.writeWithoutResponse,
                            write: char.properties.write,
                            notify: char.properties.notify,
                            indicate: char.properties.indicate,
                            authenticatedSignedWrites: char.properties.authenticatedSignedWrites,
                            reliableWrite: char.properties.reliableWrite,
                            writableAuxiliaries: char.properties.writableAuxiliaries
                        }
                    }));
                } catch (charError) {
                    serviceInfo.characteristicsError = charError.message;
                }

                serviceAnalysis.push(serviceInfo);
            }

            this.log('GATT servisleri analizi tamamlandı', 'info', serviceAnalysis);
            return serviceAnalysis;
        } catch (error) {
            this.log('GATT servisleri analizi hatası', 'error', error);
            throw error;
        }
    }

    /**
     * Bağlantı testi
     */
    async testConnection(device, serviceId = 0xFFE0, characteristicId = 0xFFE1) {
        if (!device) {
            this.log('Test için cihaz gerekli', 'error');
            return false;
        }

        try {
            this.log('Cihaza bağlanılıyor...', 'info');
            
            // GATT sunucusuna bağlan
            const server = await device.gatt.connect();
            this.log('GATT sunucusuna bağlandı', 'success');
            
            // Servisi al
            const service = await server.getPrimaryService(serviceId);
            this.log(`Servis bulundu: ${serviceId}`, 'success');
            
            // Karakteristiği al
            const characteristic = await service.getCharacteristic(characteristicId);
            this.log(`Karakteristik bulundu: ${characteristicId}`, 'success');
            
            this.connectedDevice = device;
            this.connectedCharacteristic = characteristic;
            
            // Karakteristik özelliklerini analiz et
            const charProps = {
                uuid: characteristic.uuid,
                properties: {
                    broadcast: characteristic.properties.broadcast,
                    read: characteristic.properties.read,
                    writeWithoutResponse: characteristic.properties.writeWithoutResponse,
                    write: characteristic.properties.write,
                    notify: characteristic.properties.notify,
                    indicate: characteristic.properties.indicate
                }
            };
            
            this.log('Karakteristik özellikleri', 'info', charProps);
            
            return true;
        } catch (error) {
            this.log('Bağlantı testi hatası', 'error', error);
            return false;
        }
    }

    /**
     * Mesaj gönderme testi
     */
    async testMessageSending(message = 'AA-44-1C-0F-01') {
        if (!this.connectedCharacteristic) {
            this.log('Bağlı karakteristik yok, mesaj gönderilemiyor', 'error');
            return false;
        }

        try {
            // Mesajı hex array'e çevir
            const valueArr = message.split('-');
            const messageArr = valueArr.map(value => `0x${value}`);
            const data = new Uint8Array(messageArr);

            this.log('Mesaj gönderiliyor...', 'info', { message, data: Array.from(data) });
            
            await this.connectedCharacteristic.writeValue(data);
            this.log('Mesaj başarıyla gönderildi', 'success');
            
            return true;
        } catch (error) {
            this.log('Mesaj gönderme hatası', 'error', error);
            return false;
        }
    }

    /**
     * Bildirim dinleme testi
     */
    async testNotifications() {
        if (!this.connectedCharacteristic) {
            this.log('Bağlı karakteristik yok, bildirim dinlenemiyor', 'error');
            return false;
        }

        try {
            this.log('Bildirim dinleme başlatılıyor...', 'info');
            
            const notificationHandler = (event) => {
                const value = event.target.value;
                const hexString = Array.from(new Uint8Array(value.buffer))
                    .map(b => b.toString(16).padStart(2, '0'))
                    .join('-');
                
                this.log('Bildirim alındı', 'success', { hexString, raw: Array.from(new Uint8Array(value.buffer)) });
            };

            this.connectedCharacteristic.addEventListener('characteristicvaluechanged', notificationHandler);
            await this.connectedCharacteristic.startNotifications();
            
            this.log('Bildirim dinleme başlatıldı', 'success');
            
            // 10 saniye sonra durdur
            setTimeout(async () => {
                try {
                    await this.connectedCharacteristic.stopNotifications();
                    this.connectedCharacteristic.removeEventListener('characteristicvaluechanged', notificationHandler);
                    this.log('Bildirim dinleme durduruldu', 'info');
                } catch (error) {
                    this.log('Bildirim dinleme durdurma hatası', 'error', error);
                }
            }, 10000);
            
            return true;
        } catch (error) {
            this.log('Bildirim dinleme hatası', 'error', error);
            return false;
        }
    }

    /**
     * Detaylı rapor oluştur
     */
    generateReport() {
        const report = {
            timestamp: new Date().toISOString(),
            systemInfo: this.collectSystemInfo(),
            bluetoothAnalysis: this.analyzeBluetoothAPI(),
            devices: this.devices,
            logs: this.logs,
            connectionStatus: {
                device: this.connectedDevice ? this.connectedDevice.id : null,
                characteristic: !!this.connectedCharacteristic
            }
        };

        this.log('Detaylı rapor oluşturuldu', 'info', report);
        return report;
    }

    /**
     * Raporu indir
     */
    downloadReport() {
        const report = this.generateReport();
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `bluetooth-debug-report-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.log('Rapor indirildi', 'success');
    }

    /**
     * Logları temizle
     */
    clearLogs() {
        this.logs = [];
        const logContainer = document.getElementById('debugLogs');
        if (logContainer) {
            logContainer.innerHTML = '';
        }
        this.log('Loglar temizlendi', 'info');
    }
}

// Global instance
window.bluetoothDebugger = new BluetoothDebugger();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BluetoothDebugger;
}
