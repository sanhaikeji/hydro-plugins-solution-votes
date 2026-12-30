import { addPage, NamedPage } from '@hydrooj/ui-default';

declare const UiContext: {
    solution_vote_list_urls?: Record<string, string>;
};

addPage(new NamedPage('problem_solution', () => {
    const urls = UiContext.solution_vote_list_urls;
    if (!urls || !Object.keys(urls).length) return;

    for (const voteEl of document.querySelectorAll<HTMLElement>('.vote.vote--discussion')) {
        const psid = voteEl.querySelector<HTMLInputElement>('input[name="psid"]')?.value
            || voteEl.closest('.dczcomments__item')?.querySelector<HTMLInputElement>('input[name="psid"]')?.value;
        if (!psid) continue;
        const href = urls[psid];
        if (!href) continue;
        if (voteEl.querySelector('.solution-vote-list-link')) continue;

        const link = document.createElement('a');
        link.className = 'solution-vote-list-link supplementary';
        link.href = href;
        link.textContent = '查看赞/踩名单';
        link.style.display = 'block';
        link.style.marginTop = '.35rem';
        link.style.fontSize = '.85rem';
        voteEl.appendChild(link);
    }
}));
