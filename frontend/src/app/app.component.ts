import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive],
    template: `
    <header class="nav-wrap">
      <nav class="nav">
        <a class="logo" routerLink="/stories">HN Reader + AI</a>
        <div class="links">
          <a routerLink="/stories" routerLinkActive="active">Stories</a>
          <a routerLink="/bookmarks" routerLinkActive="active">Bookmarks</a>
        </div>
      </nav>
    </header>

    <main class="page">
      <router-outlet></router-outlet>
    </main>
  `,
    styles: [
        `
      .nav-wrap {
        background: #ff6600;
        border-bottom: 1px solid #e25a00;
        position: sticky;
        top: 0;
        z-index: 10;
      }

      .nav {
        max-width: 1000px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.7rem 1rem;
        color: #111;
      }

      .logo {
        font-weight: 700;
        text-decoration: none;
      }

      .links {
        display: flex;
        gap: 0.9rem;
      }

      .links a {
        text-decoration: none;
        padding: 0.2rem 0.45rem;
        border-radius: 4px;
      }

      .links a.active {
        background: #fff7eb;
      }

      .page {
        max-width: 1000px;
        margin: 0 auto;
        padding: 1rem;
      }
    `,
    ],
})
export class AppComponent { }
