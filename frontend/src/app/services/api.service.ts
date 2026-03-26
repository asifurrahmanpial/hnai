import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Story {
    id: number;
    title: string;
    url?: string;
    score?: number;
    by?: string;
    time?: number;
    descendants?: number;
    type?: string;
}

export interface StoriesResponse {
    stories: Story[];
    total: number;
    page: number;
    pageSize: number;
    hasMore: boolean;
}

export interface Comment {
    id: number;
    author: string;
    text: string;
    created_at_i?: number;
    children?: Comment[];
}

export interface StoryDetail {
    id: number;
    title: string;
    url?: string;
    points?: number;
    author?: string;
    created_at_i?: number;
    children: Comment[];
}

export interface Bookmark {
    _id?: string;
    hnId: number;
    title: string;
    url?: string;
    points?: number;
    author?: string;
    time?: number;
    commentCount?: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface Summary {
    _id?: string;
    hnId: number;
    keyPoints: string[];
    sentiment: 'positive' | 'negative' | 'mixed' | 'neutral';
    summary: string;
    commentCount: number;
    cached?: boolean;
    themes: string[];
}

@Injectable({
    providedIn: 'root',
})
export class ApiService {
    private readonly baseUrl = environment.apiBaseUrl;

    constructor(private readonly http: HttpClient) { }

    getStories(type: 'top' | 'new' | 'best', page: number): Observable<StoriesResponse> {
        const params = new HttpParams().set('type', type).set('page', page);
        return this.http.get<StoriesResponse>(`${this.baseUrl}/hn/stories`, { params });
    }

    getStory(id: number): Observable<StoryDetail> {
        return this.http.get<StoryDetail>(`${this.baseUrl}/hn/stories/${id}`);
    }

    getBookmarks(search?: string): Observable<Bookmark[]> {
        let params = new HttpParams();
        if (search && search.trim()) {
            params = params.set('search', search.trim());
        }
        return this.http.get<Bookmark[]>(`${this.baseUrl}/bookmarks`, { params });
    }

    addBookmark(payload: Bookmark): Observable<Bookmark> {
        return this.http.post<Bookmark>(`${this.baseUrl}/bookmarks`, payload);
    }

    removeBookmark(hnId: number): Observable<{ success: boolean }> {
        return this.http.delete<{ success: boolean }>(`${this.baseUrl}/bookmarks/${hnId}`);
    }

    checkBookmark(hnId: number): Observable<{ exists: boolean; bookmark: Bookmark | null }> {
        return this.http.get<{ exists: boolean; bookmark: Bookmark | null }>(
            `${this.baseUrl}/bookmarks/${hnId}/exists`
        );
    }

    getSummary(hnId: number): Observable<Summary> {
        return this.http.post<Summary>(`${this.baseUrl}/summary/${hnId}`, {});
    }
}
