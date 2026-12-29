(() => {
    const controls = document.getElementById('paper-order');
    const buttons = controls.querySelectorAll('button');
    const byDate = document.getElementById('by-date');
    const byTopic = document.getElementById('by-topic');

    // Move the same citations between lists, retaining their original order.
    const papers = Array.from(byDate.querySelectorAll('li'), item => ({
        item,
        dateList: item.parentElement,
        topicList: document.getElementById(item.dataset.topic)
    }));

    // Keep the full chronological list available if a new paper lacks a topic.
    if (papers.some(paper => !byTopic.contains(paper.topicList))) return;

    for (const list of byTopic.querySelectorAll('ol')) {
        const count = papers.filter(paper => paper.topicList === list).length;
        list.previousElementSibling.querySelector('.count').textContent = `(${count})`;
    }

    for (const button of buttons) {
        button.addEventListener('click', () => {
            if (button.getAttribute('aria-pressed') === 'true') return;
            const showTopics = button.getAttribute('aria-controls') === byTopic.id;
            for (const { item, dateList, topicList } of papers) {
                (showTopics ? topicList : dateList).append(item);
            }
            byDate.hidden = showTopics;
            byTopic.hidden = !showTopics;
            for (const option of buttons) {
                option.setAttribute('aria-pressed', option === button);
            }
        });
    }
    controls.hidden = false;
})();
