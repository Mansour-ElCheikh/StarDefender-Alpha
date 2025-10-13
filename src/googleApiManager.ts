// src/googleApiManager.ts
import type { SessionLog, GoogleProfile } from '../types';
import { useGameStore } from '../contexts/GameContext';

// --- CONFIGURATION ---
// IMPORTANT: You must replace these placeholder values with your own.
// 1. Go to https://console.cloud.google.com/
// 2. Create a new project.
// 3. Go to "APIs & Services" -> "Credentials".
// 4. Create an "OAuth 2.0 Client ID" for a "Web application".
// 5. Under "Authorized JavaScript origins", add the URL where you are hosting this app.
// 6. Copy the "Client ID" and paste it below.
const CLIENT_ID = '1073539818975-m7iunb0bsk6l8500q71kd7agngj9q65n.apps.googleusercontent.com';

// 1. Create a new Google Sheet.
// 2. The SPREADSHEET_ID is the long string in the middle of the URL:
//    https://docs.google.com/spreadsheets/d/THIS_IS_THE_ID/edit
// 3. Make sure to share this sheet with your testers with "Editor" permissions.
const SPREADSHEET_ID = '1-9wbXuMXtSmkQsQ6b7QTkH67plCIrGI7wWsGi9dongE';

const DISCOVERY_DOC = 'https://sheets.googleapis.com/$discovery/rest?version=v4';
const SCOPES = 'https://www.googleapis.com/auth/spreadsheets';
const SHEET_RANGE = 'Sheet1!A1'; // The range to append data to. 'Sheet1!A1' appends to the first empty row.


// Type definitions for Google API objects, as they are loaded from scripts not modules.
declare global {
  interface Window {
    gapi: any;
    google: any;
    tokenClient: any;
  }
}

class GoogleApiManager {
    private gapiInited = false;
    private gisInited = false;

    public initClient(): void {
        const scriptGapi = document.createElement('script');
        scriptGapi.src = 'https://apis.google.com/js/api.js';
        scriptGapi.async = true;
        scriptGapi.defer = true;
        scriptGapi.onload = () => this.gapiLoaded();
        document.body.appendChild(scriptGapi);

        const scriptGis = document.createElement('script');
        scriptGis.src = 'https://accounts.google.com/gsi/client';
        scriptGis.async = true;
        scriptGis.defer = true;
        scriptGis.onload = () => this.gisLoaded();
        document.body.appendChild(scriptGis);
    }

    private gapiLoaded(): void {
        window.gapi.load('client', () => this.initializeGapiClient());
    }

    private async initializeGapiClient(): Promise<void> {
        await window.gapi.client.init({
            discoveryDocs: [DISCOVERY_DOC],
        });
        this.gapiInited = true;
        this.checkIfReady();
    }
    
    private gisLoaded(): void {
        window.tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: CLIENT_ID,
            scope: SCOPES,
            callback: (tokenResponse: any) => {
                if (tokenResponse && tokenResponse.access_token) {
                    this.fetchUserProfile();
                } else {
                    console.error('Invalid token response:', tokenResponse);
                    useGameStore.getState().setGoogleApiState({ isSignedIn: false, error: 'Authentication failed.' });
                }
            },
        });
        this.gisInited = true;
        this.checkIfReady();
    }

    private checkIfReady(): void {
        if (this.gapiInited && this.gisInited) {
            useGameStore.getState().setGoogleApiState({ isApiReady: true });
        }
    }

    private async fetchUserProfile(): Promise<void> {
        try {
            const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { 'Authorization': `Bearer ${window.gapi.client.getToken().access_token}` }
            });
            if (!response.ok) throw new Error('Failed to fetch user profile');
            const profile: GoogleProfile = await response.json();
            useGameStore.getState().setGoogleApiState({ isSignedIn: true, profile });
        } catch (error) {
            console.error('Error fetching user profile:', error);
            useGameStore.getState().setGoogleApiState({ isSignedIn: false, error: 'Could not fetch user profile.' });
        }
    }
    
    public handleSignIn(): void {
        if (window.gapi && window.tokenClient) {
            if (window.gapi.client.getToken() === null) {
                window.tokenClient.requestAccessToken({ prompt: 'consent' });
            } else {
                window.tokenClient.requestAccessToken({ prompt: '' });
            }
        } else {
            console.error('Google API or Token Client not initialized.');
        }
    }

    public handleSignOut(): void {
        const token = window.gapi.client.getToken();
        if (token !== null) {
            window.google.accounts.oauth2.revoke(token.access_token, () => {
                window.gapi.client.setToken(null);
                useGameStore.getState().setGoogleApiState({ isSignedIn: false, profile: null });
            });
        }
    }

    private mapLogToRow(log: SessionLog): (string | number | boolean | null)[] {
        const stats = log.finalStats;
        const accuracy = stats.shotsFired > 0 ? (stats.hits / stats.shotsFired) : 0;
        
        // This order MUST match the header row you create in your Google Sheet.
        return [
            log.startTime,
            // FIX: Retrieve difficulty from the log object directly, where it's now stored.
            log.difficulty,
            stats.finalScore,
            stats.finalLevel,
            (stats.survivalTime / 1000).toFixed(1), // seconds
            accuracy,
            stats.hitsTaken,
            stats.shotsFired,
            stats.hits,
            stats.misses,
            stats.aliensKilled.standard,
            stats.aliensKilled.swooper,
            stats.aliensKilled.minion,
            stats.ufosKilled,
            stats.powerupsCollected.shield,
            stats.powerupsCollected.rapidFire,
            stats.powerupsCollected.spreadShot,
            stats.powerupsCollected.tripleShot,
            stats.powerupsCollected.laser,
            stats.powerupsCollected.specialCrate,
            log.calibrationChanges.length,
            JSON.stringify(log.initialSettings),
            JSON.stringify(log.calibrationChanges),
            useGameStore.getState().googleApiState.profile?.email || 'unknown',
        ];
    }

    public async appendSessionLog(log: SessionLog): Promise<any> {
        if (!window.gapi?.client?.sheets) {
            throw new Error('Google Sheets API client is not available.');
        }

        const rowData = this.mapLogToRow(log);

        const request = {
            spreadsheetId: SPREADSHEET_ID,
            range: SHEET_RANGE,
            valueInputOption: 'RAW',
            insertDataOption: 'INSERT_ROWS',
            resource: {
                values: [rowData],
            },
        };
        
        return await window.gapi.client.sheets.spreadsheets.values.append(request);
    }
}

export const googleApiManager = new GoogleApiManager();