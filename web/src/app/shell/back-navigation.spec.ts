import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router, provideRouter } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { BackNavigation } from './back-navigation';

@Component({ template: '' })
class Blank {}

describe('BackNavigation', () => {
  let router: Router;
  let back: BackNavigation;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: Blank },
          { path: 'case-studies/:slug', component: Blank },
          { path: 'projects/:slug', component: Blank },
          { path: '**', component: Blank },
        ]),
        provideLocationMocks(),
      ],
    });
    router = TestBed.inject(Router);
    // Done by the app's initial navigation; tests navigate by hand, so listen for popstate here.
    router.setUpLocationChangeListener();
    back = TestBed.inject(BackNavigation);
  });

  const go = (url: string) => router.navigateByUrl(url);

  /** Browser Back, as the visitor's back button or history.back() would do it. */
  async function historyBack() {
    const done = firstValueFrom(router.events.pipe(filter((e) => e instanceof NavigationEnd)));
    TestBed.inject(Location).back();
    await done;
  }

  it('given a Case Study opened from home, then both links read "Back to home" and go one step back in history', async () => {
    await go('/');
    await go('/case-studies/approval-portal');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/', historySteps: 1 });
    expect(back.bottom()).toEqual({ label: '← Back to home', href: '/', historySteps: 1 });
  });

  it('given a Case Study opened from home, when Next is followed twice, then the top link goes back past both Nexts and the bottom link back to the previous title', async () => {
    await go('/');
    await go('/case-studies/course-builder');
    await go('/case-studies/approval-portal');
    await go('/case-studies/safety');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/', historySteps: 3 });
    expect(back.bottom()).toEqual({
      label: '← Back: Enterprise work approval portal',
      href: '/case-studies/approval-portal',
      historySteps: 1,
    });
  });

  it('given a direct arrival at a Case Study, then both links read "Back to home" and go to home at Experience', async () => {
    await go('/case-studies/safety');

    const homeAtExperience = { label: '← Back to home', href: '/#experience' };
    expect(back.top()).toEqual(homeAtExperience);
    expect(back.bottom()).toEqual(homeAtExperience);
  });

  it('given a direct arrival, when Next is followed, then the top link still goes to Experience and the bottom link back to the first Case Study', async () => {
    await go('/case-studies/safety');
    await go('/case-studies/course-builder');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/#experience' });
    expect(back.bottom()).toEqual({
      label: '← Back: SAFETY platform: where I learned to structure a codebase',
      href: '/case-studies/safety',
      historySteps: 1,
    });
  });

  it('given Next was followed from a Case Study opened from home, when browser Back is used, then the links are those of the first Case Study again', async () => {
    await go('/');
    await go('/case-studies/course-builder');
    await go('/case-studies/approval-portal');

    await historyBack();

    expect(back.top()).toEqual({ label: '← Back to home', href: '/', historySteps: 1 });
    expect(back.bottom()).toEqual({ label: '← Back to home', href: '/', historySteps: 1 });
  });

  it('given the visitor went home and opened another Case Study, then its links start again from home', async () => {
    await go('/');
    await go('/case-studies/course-builder');
    await go('/case-studies/approval-portal');
    await go('/');
    await go('/case-studies/safety');

    expect(back.bottom()).toEqual({ label: '← Back to home', href: '/', historySteps: 1 });
  });

  it('given a Project Page opened from home, then the top link reads "Back to home" and goes one step back in history', async () => {
    await go('/');
    await go('/projects/portfolio');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/', historySteps: 1 });
  });

  it('given a direct arrival at a Project Page, then the top link goes to home at Projects', async () => {
    await go('/projects/portfolio');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/#projects' });
  });

  it('given a Project Page opened from home and two more through the pager, then the top link goes back past all three', async () => {
    await go('/');
    await go('/projects/portfolio');
    await go('/projects/chat-app');
    await go('/projects/image-classifier');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/', historySteps: 3 });
  });

  it('given a direct arrival at a Project Page and a move through the pager, then the top link still goes to home at Projects', async () => {
    await go('/projects/mern-auth');
    await go('/projects/mern-product-catalogue');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/#projects' });
  });

  it('given the visitor went home and opened another Project Page, then its top link starts again from home', async () => {
    await go('/');
    await go('/projects/portfolio');
    await go('/projects/chat-app');
    await go('/');
    await go('/projects/mern-auth');

    expect(back.top()).toEqual({ label: '← Back to home', href: '/', historySteps: 1 });
  });
});
