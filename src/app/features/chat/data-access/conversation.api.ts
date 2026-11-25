import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ReponseChat } from './conversation.models';

@Injectable({ providedIn: 'root' })
export class ConversationApi {
  private readonly http = inject(HttpClient);
  private readonly base = environment.chatApiUrl;

  start(): Observable<ReponseChat> {
    return this.http.post<ReponseChat>(`${this.base}/conversations/start`, {});
  }

  envoyer(conversationId: string, message: string): Observable<ReponseChat> {
    return this.http.post<ReponseChat>(
      `${this.base}/conversations/${encodeURIComponent(conversationId)}/messages`,
      { message },
    );
  }
}
