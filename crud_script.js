class TextMessage { // Model
    constructor(user, message, date) {
        this.user = user;
        this.message = message;
        this.date = date ?? this.dateFormat(new Date())
        this.editable = false;
    }

    dateFormat(newDate){
        return {
            format: `${newDate.getDate()}/${newDate.getMonth() + 1}/${newDate.getFullYear()} ${newDate.getHours()}:${newDate.getMinutes()}:${newDate.getSeconds()}`,
            id: Number(newDate)
        };
    }

    toggleEditable(){
        this.editable = !this.editable
    }
    // textMessage behavior features here: date, specialties
};

class MessageManager { // Manage Messages at localStorage side
    constructor(key) {
        this.storeKey = key;
        this.messages = this.initiate();
    }

    initiate() {
        if (localStorage.getItem(this.storeKey)) {
            return JSON.parse(localStorage.getItem(this.storeKey)).map(textObj => {
                return new TextMessage(textObj.user, textObj.message, textObj.date)
            });
        } else {
            localStorage.setItem(this.storeKey, JSON.stringify([]));
            return [];
        }
    }
    
    getMessages() {
        return this.messages;
    }

    getObjFromId(id) {
        for (const obj of this.getMessages()) {
            if (obj.date.id === id) {
                return obj
            }
        }
        return null;
    }

    saveAll() {
        localStorage.setItem(this.storeKey, JSON.stringify(this.messages));
    }

    addMessage(user, message) {
        const newTextMessage = new TextMessage(user, message);
        this.messages.push(newTextMessage);
        this.saveAll();
    }

    deleteMessage(id) {
        const index = this.getMessages().indexOf(this.getObjFromId(id));
        this.getMessages().splice(index, 1);
        this.saveAll();
    }
    
    editMessage(id, newMessage) {
        const obj = this.getObjFromId(id);
        obj.message = newMessage;
        console.log(this.getMessages());
    }

    
}

class Interface {
    constructor(list, storage){
        this.list = list;
        this.storage = storage
    }

    render(objArr) {
        this.list.innerHTML = '';
        const arr = objArr ?? this.storage.getMessages();
        
        arr.forEach(obj => {
            const element = this.createElement(obj);
            this.list.appendChild(element);
        });
    }

    createElement(obj) {
        const li = document.createElement('li');
        li.classList.add('output');
        li.innerHTML = 
        `
        <fieldset class="message-container">
            <legend class="user">${obj.user}</legend>
            <p class="message">${obj.message}</p>
            <p class="date">${obj.date.format}</p>
            <p class="index">${obj.date.id}</p>
        </fieldset>
        <div class="message-elements">
            <div class="tools">
                <box-icon type='solid' name='message-x' class="delete" color="#ccc"></box-icon>
                <box-icon type='solid' name='edit-alt' class="edit" color="#ccc"></box-icon>
            </div>
        </div>
        `
        return li
    }

    clearForm() {
        document.getElementById('userInput').value = '';
        document.getElementById('textInput').value = '';
        document.querySelector('.submitbtn').blur();
    }
}

class WarningElement {
    constructor(timeouter, color){
        this.dom = document.querySelector('.contents');
        this.timeout = timeouter;
        this.color = color;
        this.element = this.initiate();
    }
    
    initiate() {
        const element = document.createElement('p');
        element.classList.add('warn');
        return element
    }
    
    warn(message){
        // console.log(this.element);        
        this.element.innerHTML = message;
        this.dom.append(this.element);
        this.element.classList.remove('warnup');
        void this.element.offsetWidth;
        this.element.classList.add('warnup');
        this.timeout.initiate(() => {this.clearWarn()}, 3000);
    }

    clearWarn(){
        this.element.classList.remove('warnup');
        this.element.addEventListener("transitionend", () => {
            this.element.innerHTML = "";
        }, { once: true });;
    }
}

class Timeouter {
    constructor() {
        this.instance = null;
    }

    initiate(callback, delay, ...args){
        clearTimeout(this.instance);
        this.instance = setTimeout(() => {callback(...args)}, delay);
    }
}

const storage = new MessageManager("crudsave");                                         // this manager variable manages the list storage
const interface = new Interface(document.querySelector('.text-messages'), storage);     // this manager variable manages the list DOM

document.addEventListener('DOMContentLoaded', () => {interface.render()});

const warnEmptyTimeout = new Timeouter();
const warnEmptyFields = new WarningElement(warnEmptyTimeout);
const formEl = document.getElementById('formElement'); 

formEl.addEventListener('submit', e => {                        // add list
    e.preventDefault();
    const user = document.getElementById('userInput').value;
    const message = document.getElementById('textInput').value;
    
    if (!user || !message) {
        warnEmptyFields.warn('please complete fields');
        return;
    }
    storage.addMessage(user, message);
    interface.clearForm();
    interface.render();
})

document.addEventListener('click', (event) => {     //delegations
    const targetElement = event.target.closest('li.output');
    let targetId;

    if (targetElement) {
        targetId = Number(targetElement.querySelector('.index').innerHTML);
    }

    //delete
    if (event.target.matches('.delete')) {
        storage.deleteMessage(targetId);
        interface.render();
    }
    
    //edit
    if (event.target.matches('.edit')) {
        const field = targetElement.querySelector('fieldset.message-container');
        const obj = storage.getObjFromId(targetId);
        obj.toggleEditable();
        if (obj.editable === true) {
            field.classList.add('message-edit');
            field.setAttribute('contenteditable', true);
        } else {
            field.classList.remove('message-edit');
            field.setAttribute('contenteditable', false);
            storage.editMessage(targetId, field.querySelector('p.message').textContent);
        }

        if (storage.getMessages().every(obj => {return obj.editable === false})) {
            storage.saveAll();
        }
    }
})

const searchBar = document.getElementById('searchBar');

searchBar.addEventListener('keyup', (event) => {    // filter
    if (searchBar.value) {
        const regexp = new RegExp(searchBar.value, 'gi');
        const arr = storage.getMessages()
        .filter(obj => {
            return regexp.test(obj.message);
        }).map(obj => ({
            ...obj,
            message: obj.message.replace(regexp, match => `<mark>${match}</mark>`)
        }))
        interface.render(arr);
    } else {
        interface.render();
    }
})