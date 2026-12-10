describe('Demo Blaze UI Tests', () => {
  beforeEach(() => {
    cy.visit('https://www.demoblaze.com/')
  })
  
  it('passes', () => {
    cy.get('#cat').should("have.text", "CATEGORIES")
  })
})  